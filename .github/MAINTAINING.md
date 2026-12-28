# Looking after this repository

How it works, and what there is to do. Who wants to make a theme needs none of this: that is in the [guide](../GUIDE.md).

## How it works

| What | Where |
| --- | --- |
| The themes | [`themes`](../themes), one file each |
| What a theme can say | `scripts/format.mjs`. `node scripts/describe.mjs` writes the schema and the tables of [`OPTIONS.md`](../OPTIONS.md) from it |
| What is checked in a pull request | `scripts/check.mjs`, with `rules.mjs`, `colors.mjs`, `drawings.mjs` and `words.mjs`, in the workflow **Check** |
| The files people download | The release [`themes`](https://github.com/shadijhade/glint-themes/releases/tag/themes), which `scripts/release.mjs` keeps the same as the folder |
| The list Glint reads, and the gallery | GitHub Pages. `scripts/build.mjs` writes them |
| The server that takes themes from Glint | [`server`](../server), at Cloudflare. [How it is set up](#the-server-that-takes-themes) |

**Publish** does the last two. It runs when something comes into `master`, every three hours for the counts, and by hand. A theme
that was taken in is in the list a few minutes later, and the web takes up to ten more to show it.

GitHub counts how often each file of a release was downloaded, and begins anew when a file is replaced. So `counts.json` keeps what
was counted before, and **Publish** reads it from the web each time. Where it can't, it stops before it changes anything.

## A pull request with a theme

1. For somebody's first one, the check waits until you press **Approve and run**. Look at **Files changed** before: there should be
   one file in `themes`, and nothing in `.github` or `scripts`. The check runs the scripts as the pull request has them, and has
   nothing in it that is worth taking. One that was sent from Glint is opened by the server, and its check starts by itself.
2. The summary of the check has a link to a page with pictures of the theme.
3. Press **Squash and merge**. All else goes by itself.

What to turn down is in [the guide](../GUIDE.md#what-is-turned-down). Taste is no reason.

Themes come under the [MIT license](../LICENSE), as the list in each pull request says.

## Who can change what

`master` is protected by two rulesets, under **Settings**, **Rules**:

- **Only the owner changes master.** Nobody else can push to it or merge into it, not even somebody who can write to the
  repository. To let somebody help, add them to the bypass list of this ruleset.
- **What comes into master.** It can't be deleted or rewritten, and what comes in is a pull request that passed the check. The
  owner can pass that by.

The workflows never push to a branch. **Publish** may write to the release and to Pages, and **Check** may only read. The app that
the server opens pull requests with can make branches here, and can't change `master`.

## The server that takes themes

When somebody presses **Submit** in Glint, their theme goes to `https://glint-themes.rafd.tech`. The server looks at it with
`scripts/rules.mjs`, puts it on a branch of its own that begins with `theme/`, and opens a pull request as an app of GitHub. If the
same Glint sends a theme with the same name again, its pull request is changed. So a pull request that was looked at can be another a
minute later: look at **Files changed** right before you merge.

It takes 5 new themes and 30 tries a day from one address, and none while 50 wait here. The numbers are in `server/worker.mjs` and
`server/offer.mjs`.

To set it up, once:

1. Make the app: [**New GitHub App**](https://github.com/settings/apps/new). Any name, and the address of this repository as its
   homepage. Take the tick from **Active** under **Webhook**. Under **Repository permissions**, give **Contents** and **Pull requests**
   each **Read and write**, and nothing else. It is for **Only on this account**.
2. Write its **Client ID** into `server/wrangler.toml`, as `GITHUB_APP`.
3. Under **Credentials**, **Key pairs**, press **New key**, which downloads a file. Then **Install App**, for this repository only.
4. In this folder, put the key in with the command below, and delete the file.
5. Send the server off with `npx wrangler deploy --config server/wrangler.toml`. That makes the address `glint-themes.rafd.tech` too.

```powershell
Get-Content -Raw <the file> | npx wrangler secret put GITHUB_APP_KEY --config server/wrangler.toml
```

After a change to `scripts/rules.mjs`, `scripts/format.mjs` or `server`, do the last step again. Until then the server goes by the rules
from before, and the check of the pull request by the new ones. The new rules can take five minutes to arrive: a server that is
just being asked something keeps the old ones for so long.

**To stop it**, suspend the app under **Settings**, **Applications**. Glint then says that the theme wasn't taken, and offers the way
over GitHub's own page. Whoever has the app's key can write to every branch but `master`, and to the files of the release, so the key is
nowhere but at Cloudflare. If it gets out, delete it on the app's page and make another.

## Settings that matter

- **Pages** has **GitHub Actions** as its source.
- **Release immutability** is off, for the files of the release have to change.
- **Actions**, **General**: somebody's first pull request needs approval to run, and workflows can't approve pull requests.
- **General**: **Automatically delete head branches** is on, so that the branches of themes that were taken in go away.

## Things that come up

- **The counts stopped changing.** GitHub stops runs by the clock once nothing has happened here for 60 days. Turn **Publish** on
  again under **Actions**.
- **The counts are gone for good.** Run **Publish** by hand with **fresh**. It begins with what GitHub has counted of the files
  that are there.
- **Many themes.** A release holds 1000 files, and **Publish** says so from 900 themes on. Glint reads a list of up to 4 MB, where
  one theme needs one or two KB, and the checks say so from 3 MB on.
- **Glint has other options or drawings.** Set `GLINT_SOURCE` to its folder and run `node --test`: it names what is another here.
  The options are in `scripts/format.mjs`, and `node scripts/sync-art.mjs <Glint's folder>` copies the drawings into `art`. Then run
  `node scripts/describe.mjs`.

## To work on it

- `node --test` runs the tests. It needs Node 22 or newer, and nothing has to be installed. The server is tested with a GitHub that is
  made up, in `tests/pulls.mjs`.
- `node scripts/build.mjs --sample` writes the gallery with made-up themes into `dist`, and with `--local` it has those that are here.
  Open `dist/index.html`.
- What a chat shows of a link to the gallery is `site/card.jpg`. That was put together by hand, of pictures in `dist/covers`.
- To see the themes here in Glint before they are published, write them with `node scripts/build.mjs --local`, let any small web
  server give out `dist`, and start a debug build of Glint with that address in `GLINT_THEMES`.
