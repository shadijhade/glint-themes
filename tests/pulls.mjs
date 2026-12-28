// A GitHub to test server/ with: the app's token, commits, branches and pull requests, in memory. It takes nothing without the
// token, gives a token only for what the app's key has signed, and refuses what GitHub refuses.

import { createHash, generateKeyPairSync, verify } from 'node:crypto';
import { createServer } from 'node:http';

const REPOSITORY = 'shadijhade/glint-themes';
const APP = 'Iv23test';
const TOKEN = 'ghs_test';

const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
/** The app's key in the form that GitHub gives it in, and in the newer one. */
const KEY = pair.privateKey.export({ type: 'pkcs1', format: 'pem' });
const NEWER_KEY = pair.privateKey.export({ type: 'pkcs8', format: 'pem' });

const idOf = (value) => createHash('sha1').update(JSON.stringify(value)).digest('hex');
const read = (part) => JSON.parse(Buffer.from(part, 'base64url').toString());

export class Pulls {
  /** `themes` are the files that are in `master`, by their names. */
  constructor(themes = {}) {
    Object.assign(this, { trees: new Map(), commits: new Map(), refs: new Map(), all: [], log: [], fault: undefined });
    const files = Object.entries(themes).map(([file, text]) => [`themes/${file}`, text]);
    this.refs.set('heads/master', this.commit({ tree: this.tree(files), parents: [], message: 'The themes' }));
  }

  tree(files) {
    const sorted = [...files].sort(([one], [other]) => (one < other ? -1 : 1));
    const sha = idOf(sorted);
    this.trees.set(sha, new Map(sorted));
    return sha;
  }

  commit(commit) {
    const sha = idOf(commit);
    this.commits.set(sha, commit);
    return sha;
  }

  /** The files on `branch`, and the messages of its commits, the last one first. */
  filesOn(branch) {
    return this.trees.get(this.commits.get(this.refs.get(`heads/${branch}`)).tree);
  }

  messagesOn(branch) {
    const messages = [];
    for (let at = this.refs.get(`heads/${branch}`); at; [at] = this.commits.get(at).parents) messages.push(this.commits.get(at).message);
    return messages;
  }

  /** Somebody takes a pull request in, or closes it. */
  merge(number) {
    const pull = this.all[number - 1];
    const master = this.refs.get('heads/master');
    const { tree } = this.commits.get(this.refs.get(`heads/${pull.branch}`));
    this.refs.set('heads/master', this.commit({ tree, parents: [master], message: pull.title }));
    this.refs.delete(`heads/${pull.branch}`);
    Object.assign(pull, { state: 'closed', merged_at: '2026-12-28T12:00:00Z' });
  }

  close(number) {
    this.all[number - 1].state = 'closed';
  }

  shown({ branch, repository = REPOSITORY, ...pull }) {
    const sha = this.refs.get(`heads/${branch}`) ?? '0'.repeat(40);
    return { ...pull, html_url: `https://github.com/${REPOSITORY}/pull/${pull.number}`, head: { ref: branch, sha, repo: { full_name: repository } } };
  }

  /** What it answers: a status, and what is in the answer. */
  answer(method, address, headers, text) {
    const { pathname, searchParams: query } = new URL(address);
    const body = text ? JSON.parse(text) : undefined;
    this.log.push(`${method} ${pathname}`);
    if (this.fault?.(method, pathname)) return [503, { message: 'it is told to fail' }];
    const [, token] = /^Bearer (.+)$/.exec(headers.get('authorization') ?? '') ?? [];
    if (!headers.get('user-agent')) return [403, { message: 'Request forbidden by administrative rules' }];

    if (pathname === `/repos/${REPOSITORY}/installation` || pathname === '/app/installations/7/access_tokens') {
      const [head, claims, sign] = token.split('.');
      const isSigned = verify('sha256', Buffer.from(`${head}.${claims}`), pair.publicKey, Buffer.from(sign, 'base64url'));
      const { iss, iat, exp } = read(claims);
      const now = Date.now() / 1000;
      if (!isSigned || read(head).alg !== 'RS256' || iss !== APP || iat > now || exp < now || exp - now > 600) return [401, { message: 'Bad credentials' }];
      if (method === 'GET') return [200, { id: 7 }];
      this.asked = body;
      return [201, { token: TOKEN }];
    }
    if (token !== TOKEN) return [401, { message: 'Bad credentials' }];

    const path = pathname.slice(`/repos/${REPOSITORY}`.length);
    const ref = /^\/git\/refs?\/(.+)$/.exec(path)?.[1];
    if (method === 'GET' && path === '/pulls') {
      const [, branch] = query.get('head')?.split(':') ?? [];
      const found = this.all.filter((pull) => (query.get('state') === 'all' || pull.state === 'open') && (!branch || pull.branch === branch));
      return [200, found.reverse().map((pull) => this.shown(pull)).slice(0, Number(query.get('per_page')))];
    }
    if (method === 'POST' && path === '/pulls') {
      if (!this.refs.has(`heads/${body.head}`)) return [422, { message: 'Validation Failed' }];
      return [201, this.shown(this.open(body.head, body))];
    }
    if (method === 'HEAD' && path.startsWith('/contents/')) return [this.filesOn(query.get('ref')).has(path.slice('/contents/'.length)) ? 200 : 404];
    if (method === 'GET' && path.startsWith('/git/commits/')) {
      const commit = this.commits.get(path.split('/').at(-1));
      return commit ? [200, { ...commit, tree: { sha: commit.tree } }] : [404, { message: 'Not Found' }];
    }
    if (method === 'POST' && path === '/git/trees') {
      const files = body.tree.map(({ path: file, content }) => [file, content]);
      return [201, { sha: this.tree(new Map([...this.trees.get(body.base_tree), ...files])) }];
    }
    if (method === 'POST' && path === '/git/commits') return [201, { sha: this.commit(body) }];
    if (method === 'POST' && path === '/git/refs') {
      const name = body.ref.slice('refs/'.length);
      if (this.refs.has(name)) return [422, { message: 'Reference already exists' }];
      this.refs.set(name, body.sha);
      return [201, {}];
    }
    if (ref && !this.refs.has(ref)) return method === 'GET' ? [404, { message: 'Not Found' }] : [422, { message: 'Reference does not exist' }];
    if (ref && method === 'GET') return [200, { object: { sha: this.refs.get(ref) } }];
    if (ref && method === 'DELETE') {
      this.refs.delete(ref);
      return [204];
    }
    if (ref && method === 'PATCH') {
      if (this.commits.get(body.sha).parents[0] !== this.refs.get(ref)) return [422, { message: 'Update is not a fast forward' }];
      this.refs.set(ref, body.sha);
      return [200, {}];
    }
    return [404, { message: 'Not Found' }];
  }

  /** Opens a pull request for `branch`. Those of people are from a `repository` of theirs. */
  open(branch, { title = '', body = '', repository } = {}) {
    const pull = { number: this.all.length + 1, state: 'open', merged_at: null, title, body, branch, repository };
    this.all.push(pull);
    return pull;
  }

  /** What stands in for `fetch`. */
  get fetch() {
    return async (address, { method = 'GET', headers, body } = {}) => {
      const [status, answer] = this.answer(method, address, new Headers(headers), body);
      return new Response(answer === undefined ? null : JSON.stringify(answer), { status });
    };
  }

  /** The same as a server, to try the Worker with in `wrangler dev`. */
  async serve(port = 0) {
    const server = createServer(async (request, response) => {
      const parts = [];
      for await (const part of request) parts.push(part);
      const [status, answer] = this.answer(request.method, `http://api.test${request.url}`, new Headers(request.headers), Buffer.concat(parts).toString());
      response.writeHead(status).end(answer === undefined ? undefined : JSON.stringify(answer));
    });
    await new Promise((done) => server.listen(port, '127.0.0.1', done));
    return server;
  }
}

export { APP, KEY, NEWER_KEY };
