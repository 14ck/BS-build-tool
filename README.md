# bs-build-tool

Puts a single-page web UI on a BrightSign player without BrightAuthor:connected.

[![npm version](https://img.shields.io/npm/v/bs-build-tool.svg)](https://www.npmjs.com/package/bs-build-tool)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **2.0 is a beta.** The files it writes follow a layout that already runs on M3's clock-display
> players. The generated `autorun.brs` options (the on-screen keyboard, the inspector and
> `insecureHttps`) haven't all been tested on a player yet. Check a player before you rely on it.
> Install it with the `beta` tag. `latest` is still 1.0.1.

## What it does

`bs-build` runs your build, then writes `bs-dist/`. Copy the contents of that folder to the root of
an SD card, and the player shows your UI when it starts:

```text
bs-dist/
├── autorun.brs        generated: opens index.html full screen in an HTML widget
├── config.json        generated: the settings the page reads when it starts (Core address, …)
├── index.html         your built page, copied from dist/
├── logo.svg           any other files from dist/ (images, fonts), copied as they are
└── virtualKeyboard/   only when the on-screen keyboard is on
```

It was written for [qrwc-svelte](https://www.npmjs.com/package/qrwc-svelte) Q-SYS touch panels.
It works for any page that reads its settings from a `config.json` next to it, or that has no
settings at all.

## Quick start

1. **Install** (Node 18 or later):

   ```bash
   npm install --save-dev bs-build-tool@beta      # or: pnpm add -D bs-build-tool@beta
   ```

2. **Set it up.** Run `npx bs-build` once. It adds a `bsBuild` block and a `bs-build` script to
   `package.json`, then stops. Fill in the block for the site:

   ```json
   "bsBuild": {
     "buildCommand": "npm run build",
     "output": { "width": 1920, "height": 1080 },
     "config": { "coreIp": "10.0.0.5", "redundantCoreIp": "", "secure": true }
   }
   ```

3. **Keep secrets out of git.** Put the Core's access key, if it needs one, in
   `bs-build.local.json`. Then add that file and `bs-dist/` to `.gitignore`:

   ```json
   { "apiKey": "…" }
   ```

4. **Build:**

   ```bash
   npm run bs-build
   ```

5. **Deploy.** Copy everything inside `bs-dist/` (not the folder itself) to the root of a FAT32 or
   exFAT SD card. Put the card in the player and power-cycle it.

## Settings

All of these go in `"bsBuild"` in `package.json`. The full reference is
[docs/configuration.md](docs/configuration.md).

| Setting           | Default                 | What it does                                                           |
| ----------------- | ----------------------- | ---------------------------------------------------------------------- |
| `buildCommand`    | `<pm> run build`        | Runs before copying. `""` uses `dist/` as it is.                       |
| `distDir`         | `"dist"`                | Where the build puts `index.html`                                      |
| `outDir`          | `"bs-dist"`             | What gets written; emptied on every run                                |
| `output`          | `1920 × 1080`           | Size of the HTML widget: the player's output resolution                |
| `startDelayMs`    | `10000`                 | Wait before showing the page, so the network is up                     |
| `config`          | `{ coreIp: "", … }`     | Written as `config.json`, with `bs-build.local.json` merged over it   |
| `insecureHttps`   | `true`                  | Accept the Q-SYS Core's self-signed certificate                        |
| `virtualKeyboard` | `false`                 | `{ "source": "<folder>" }` adds BrightSign's on-screen keyboard        |
| `inspector`       | `false`                 | Chrome DevTools on port 2999, for debugging                            |

Run `bs-build --skip-build` (or `-s`) to package what's already in `dist/`.

## Docs

- [How the SD-card flow works](docs/deployment-flow.md): building, preparing the card, updating a
  player, and moving a player that BrightAuthor:connected set up
- [Configuration](docs/configuration.md): every setting, `config.json` and `autorun.brs`
- [On-screen keyboard](docs/virtual-keyboard.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Migrating from 1.x](docs/migrating-from-1.x.md)
- [Examples](examples/)

## Still need the BrightAuthor pool-file swap?

1.x copied `dist/index.html` to `bsdist/<sha1-name>`, so it could replace the page inside a
published BrightAuthor:connected presentation. 2.0 doesn't do that any more. Projects that still
deploy that way should stay on 1.x:

```bash
npm install --save-dev bs-build-tool@^1
```

## License

MIT. Made for the people who have the task of designing AV UIs that run on a BrightSign player.
