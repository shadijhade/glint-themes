// The server that a theme goes to when somebody presses Submit in Glint. It looks at the theme as the check of a pull request
// does, and opens that pull request as an app of GitHub, so whoever made the theme needs no account there.
//
// It runs at Cloudflare. The only thing it keeps is how often themes came from an address, for a day, and the address itself is
// not in that. .github/MAINTAINING.md says how it is set up.

import { LIMITS } from '../scripts/format.mjs';
import { GitHub, Refused } from './github.mjs';
import { hashed, offer, refusal } from './offer.mjs';

const REPOSITORY = 'shadijhade/glint-themes';
const GUIDE = `https://github.com/${REPOSITORY}/blob/master/GUIDE.md`;
const DAY = 24 * 60 * 60 * 1000;
/** How often a theme can come from one address within a day, and how many of those can be new. */
export const MOST = { tries: 30, opened: 5 };

const told = ({ status, ...answer }) => Response.json(answer, { status });

/** The text that was sent. None where it is longer than a theme can be. */
async function textOf({ body }) {
  const [decoder, parts] = [new TextDecoder(), []];
  let size = 0;
  for await (const part of body ?? []) {
    size += part.length;
    if (size > LIMITS.bytes) return undefined;
    parts.push(decoder.decode(part, { stream: true }));
  }
  return parts.join('') + decoder.decode();
}

/** What an `address` is counted as: of one with colons its first half, as whoever has that has all of the second half too. */
export function whence(address) {
  if (!address.includes(':')) return address;
  const [head, tail] = address.split('::').map((half) => half.split(':').filter(Boolean));
  const between = tail === undefined ? [] : Array(Math.max(8 - head.length - tail.length, 0)).fill('0');
  return [...head, ...between, ...(tail ?? [])].slice(0, 4).join(':');
}

export default {
  async fetch(request, env) {
    // Somebody who looks what there is at this address.
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/themes') return Response.redirect(GUIDE, 302);
    const key = request.headers.get('glint-key') ?? '';
    if (!/^[0-9a-f]{64}$/.test(key)) return told(refusal(400, 'key', 'A theme comes with a key of its sender: 64 digits, in the header Glint-Key.'));
    const text = await textOf(request);
    if (text === undefined) return told(refusal(413, 'big', `A theme has ${LIMITS.bytes / 1024} KB at the most.`));
    const from = whence(request.headers.get('cf-connecting-ip') ?? '');
    const door = env.DOOR.get(env.DOOR.idFromName('door'));
    return door.fetch('https://door/', { method: 'POST', headers: { key, from }, body: text });
  },
};

/** Counts, and takes one theme after the other: of two with the same name the second is told so. There is one for everybody. */
export class Door {
  constructor({ storage }, env) {
    Object.assign(this, { storage, env, last: Promise.resolve() });
  }

  async fetch(request) {
    const [key, from, text] = [request.headers.get('key'), request.headers.get('from'), await request.text()];
    if (!(await this.counts('tries', from))) return told(refusal(429, 'often', 'No more themes can come from here today.'));
    const answer = this.last.then(() => this.take(text, key, from));
    this.last = answer;
    return answer;
  }

  async take(text, key, from) {
    const { GITHUB_APP: app, GITHUB_APP_KEY: secret = '', GITHUB_API: api } = this.env;
    const github = new GitHub({ repository: REPOSITORY, app, key: secret, api });
    try {
      return told(await offer(text, key, github, () => this.counts('opened', from)));
    } catch (error) {
      // Of GitHub's this says which request it was, and nothing of the theme or its sender.
      console.error(error instanceof Refused ? error.message : error.stack);
      return told(refusal(502, 'github', "The theme couldn't be handed on to GitHub."));
    }
  }

  /** Counts one more of `what` for an address. Whether there can be one more today. */
  async counts(what, from) {
    let salt = await this.storage.get('salt');
    if (salt === undefined) {
      salt = crypto.randomUUID();
      await this.storage.put('salt', salt);
      await this.storage.setAlarm(Date.now() + DAY);
    }
    // With the salt goes all that could lead back to the address.
    const name = `${what} ${await hashed(`${salt} ${from}`, 32)}`;
    const count = (await this.storage.get(name)) ?? 0;
    if (count >= MOST[what]) return false;
    await this.storage.put(name, count + 1);
    return true;
  }

  /** The day is over. */
  async alarm() {
    await this.storage.deleteAll();
  }
}
