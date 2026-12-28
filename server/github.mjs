// GitHub, as the app that opens the pull requests has it. The app's key proves who asks, and gets a token for this one
// repository that lasts an hour and can do two things.

const API = 'https://api.github.com';
/** All that the token may do. The app may do no more itself. */
const PERMISSIONS = { contents: 'write', pull_requests: 'write' };
/** How many milliseconds GitHub has for an answer. */
const PATIENCE = 20_000;

/** GitHub refused, or didn't answer. */
export class Refused extends Error {
  constructor(what, status) {
    super(`${what}: ${status ?? 'no answer'}`);
    this.status = status;
  }
}

const bytesOf = (base64) => Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
const inAddress = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** `parts` one after the other, as a value of DER that begins with `tag`. */
function der(tag, ...parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const digits = size < 128 ? [size] : [0x82, size >> 8, size & 255];
  return Uint8Array.from([tag, ...digits, ...parts.flatMap((part) => [...part])]);
}
/** "This is a key of RSA", in DER. */
const IS_RSA = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];

/** The app's private key, from the text of the file that GitHub gives. That is in an older form than `crypto` reads. */
function keyOf(text) {
  const bytes = bytesOf(text.replace(/-----[^-]+-----|\s/g, ''));
  const isOld = text.includes('BEGIN RSA PRIVATE KEY');
  const whole = isOld ? der(0x30, [0x02, 0x01, 0x00], IS_RSA, der(0x04, bytes)) : bytes;
  return crypto.subtle.importKey('pkcs8', whole, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

export class GitHub {
  /** `repository` is one such as `someone/themes`, `app` the client ID of the app and `key` the text of its private key. */
  constructor({ repository, app, key, api = API, fetch: send = (...asked) => fetch(...asked) }) {
    Object.assign(this, { repository, app, key, api, send, token: undefined });
  }

  /** Gets the token that all of the other requests need. */
  async open() {
    const now = Math.floor(Date.now() / 1000);
    // A minute back, for a clock that is slow. GitHub takes one of ten minutes at the most.
    const said = [{ alg: 'RS256', typ: 'JWT' }, { iat: now - 60, exp: now + 480, iss: this.app }];
    const text = said.map((part) => inAddress(new TextEncoder().encode(JSON.stringify(part)))).join('.');
    const sign = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await keyOf(this.key), new TextEncoder().encode(text));
    const proof = `${text}.${inAddress(new Uint8Array(sign))}`;
    const { id } = await this.ask('GET', `/repos/${this.repository}/installation`, { token: proof });
    const body = { repositories: [this.repository.split('/')[1]], permissions: PERMISSIONS };
    ({ token: this.token } = await this.ask('POST', `/app/installations/${id}/access_tokens`, { token: proof, body }));
  }

  /** What GitHub answers. Where it says one of the `fine` errors, that is nothing. */
  async ask(method, path, { body, token = this.token, fine = [] } = {}) {
    const what = `${method} ${path.split('?')[0]}`;
    const headers = {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'user-agent': 'glint-themes',
      'x-github-api-version': '2022-11-28',
    };
    const asked = { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(PATIENCE) };
    let answer;
    try {
      answer = await this.send(`${this.api}${path}`, asked);
    } catch {
      throw new Refused(what);
    }
    if (fine.includes(answer.status)) return undefined;
    if (!answer.ok) throw new Refused(what, answer.status);
    const text = await answer.text();
    // Without a body there is still something to tell from nothing.
    return text === '' ? {} : JSON.parse(text);
  }

  /** The same for a `path` in the repository. */
  here(method, path, more) {
    return this.ask(method, `/repos/${this.repository}${path}`, more);
  }
}
