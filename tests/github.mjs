// A GitHub to test with: the few requests scripts/release.mjs makes, answered from memory, and the published pages. It
// counts downloads and refuses what GitHub refuses. It can be told to fail.

import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

const REPOSITORY = 'someone/glint-themes';

export class GitHub {
  constructor() {
    Object.assign(this, { release: undefined, assets: [], pages: new Map(), log: [], faults: [], next: 1 });
    this.root = 'https://api.test';
  }

  /** Makes the requests that `when` picks fail as `how` says: a status, an answer, or a function that throws. */
  fail(when, how, times = Infinity) {
    this.faults.push({ when, how, times });
  }

  mend() {
    this.faults = [];
  }

  /** What changed something, as "POST new.harbor.json". */
  get changes() {
    return this.log.filter(({ method }) => method !== 'GET').map(({ method, about }) => `${method} ${about}`.trim());
  }

  /** Someone gets a theme, as Glint does. */
  download(name, times = 1) {
    const asset = this.assets.find((one) => one.name === name);
    if (!asset) throw new Error(`There is no ${name} to download`);
    asset.download_count += times;
    return asset.bytes.toString();
  }

  answer(method, address, body) {
    const url = new URL(address);
    const { pathname: path, searchParams: query } = url;
    const reply = (status, value, headers = {}) => ({ status, headers, body: value === undefined ? '' : JSON.stringify(value) });
    const no = (status, message) => reply(status, { message });
    const asset = this.assets.find(({ id }) => path === `/repos/${REPOSITORY}/releases/assets/${id}`);
    const about = query.get('name') ?? asset?.name ?? '';
    const call = { method, path, about, body };
    this.log.push(call);

    const fault = this.faults.find(({ when, times }) => times > 0 && when(call));
    if (fault) {
      fault.times -= 1;
      if (typeof fault.how === 'number') return no(fault.how, 'it is told to fail');
      const answer = fault.how(call);
      if (answer) return answer;
    }

    if (path.startsWith('/pages/')) {
      const page = this.pages.get(path.slice('/pages/'.length));
      return page === undefined ? { status: 404, headers: {}, body: '<h1>404</h1>' } : { status: 200, headers: {}, body: page };
    }
    if (path === `/repos/${REPOSITORY}/releases/tags/themes` && method === 'GET') {
      return this.release ? reply(200, this.shown()) : no(404, 'Not Found');
    }
    if (path === `/repos/${REPOSITORY}/releases` && method === 'POST') {
      if (this.release) return no(422, 'Validation Failed');
      this.release = { id: 7, body: '', ...JSON.parse(body) };
      return reply(201, this.shown());
    }
    if (path === `/repos/${REPOSITORY}/releases/7` && method === 'PATCH') {
      Object.assign(this.release, JSON.parse(body));
      return reply(200, this.shown());
    }
    if (path === `/repos/${REPOSITORY}/releases/7/assets` && method === 'GET') {
      const [size, page] = [Number(query.get('per_page') ?? 30), Number(query.get('page') ?? 1)];
      return reply(200, this.assets.slice((page - 1) * size, page * size).map(shownAsset));
    }
    if (path === '/uploads/7/assets' && method === 'POST') {
      if (this.assets.some(({ name }) => name === about)) return no(422, 'Validation Failed: already_exists');
      return reply(201, shownAsset(this.put(about, Buffer.from(body))));
    }
    if (asset && method === 'PATCH') {
      const { name } = JSON.parse(body);
      if (this.assets.some((other) => other !== asset && other.name === name)) return no(422, 'Validation Failed: already_exists');
      asset.name = name;
      return reply(200, shownAsset(asset));
    }
    if (asset && method === 'DELETE') {
      this.assets = this.assets.filter((other) => other !== asset);
      return { status: 204, headers: {}, body: '' };
    }
    return no(404, 'Not Found');
  }

  /** Puts a file there. */
  put(name, bytes, more = {}) {
    const digest = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
    const asset = { id: (this.next += 1), name, bytes, digest, state: 'uploaded', download_count: 0, ...more };
    this.assets.push(asset);
    return asset;
  }

  shown() {
    return { ...this.release, upload_url: `${this.root}/uploads/7/assets{?name,label}` };
  }

  /** What stands in for `fetch`. */
  get fetch() {
    return async (address, { method = 'GET', body } = {}) => {
      const { status, headers, body: text } = this.answer(method, address, body);
      return new Response(status === 204 ? null : text, { status, headers });
    };
  }

  /** The same as a server, for the scripts as a workflow runs them. */
  async serve() {
    const server = createServer(async (request, response) => {
      const parts = [];
      for await (const part of request) parts.push(part);
      const { status, headers, body } = this.answer(request.method, `${this.root}${request.url}`, Buffer.concat(parts));
      response.writeHead(status, headers).end(body);
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    this.root = `http://127.0.0.1:${server.address().port}`;
    return () => new Promise((done) => server.close(done));
  }
}

const shownAsset = ({ id, name, state, digest, download_count }) => ({ id, name, state, digest, download_count });

export { REPOSITORY };
