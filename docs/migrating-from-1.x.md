# Migrating from 1.x

1.x and 2.0 deploy in different ways:

|                     | 1.x                                                         | 2.0                                                      |
| ------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| What runs the page  | a BrightAuthor:connected presentation                       | bs-build's own `autorun.brs`                             |
| Output              | `bsdist/sha1-<hash>`: `index.html` renamed to the pool file | `bs-dist/`: everything for the card's root               |
| How you deploy      | overwrite that pool file on the card                        | copy `bs-dist/` to the card's root                       |
| Core settings       | compiled into `index.html`                                  | `config.json`, read by the page when it starts           |
| Keyboard, certificates | from the presentation (`.bpfx`)                          | `bsBuild.virtualKeyboard`, `bsBuild.insecureHttps`        |

**Not ready to move a project?** Pin it to 1.x: `npm install --save-dev bs-build-tool@^1`.
`^1.0.0` never installs 2.0 by itself.

## package.json

Before (1.x):

```json
"scripts": {
  "build": "vite build && npm run bs-build",
  "bs-build": "node node_modules/bs-build-tool/index.js"
},
"config": {
  "filename": "index.html",
  "newfile": "sha1-d06ccd060ac05d341fe493901dc49336352db26c",
  "buildCommand": ""
}
```

After (2.0):

```json
"scripts": {
  "build": "vite build",
  "bs-build": "bs-build"
},
"bsBuild": {
  "buildCommand": "npm run build",
  "output": { "width": 1920, "height": 1080 },
  "insecureHttps": true,
  "virtualKeyboard": { "source": "brightsign/virtualKeyboard" },
  "config": { "coreIp": "10.0.0.5", "redundantCoreIp": "", "secure": true }
}
```

Steps:

1. `npm install --save-dev bs-build-tool@beta`.
2. **Remove `npm run bs-build` from `build`.** In 2.0, bs-build runs the build itself, not the
   other way round. If `build` still calls bs-build, bs-build refuses to run.
3. **Remove `filename`, `newfile` and `buildCommand` from `config`.** If you delete `bsBuild` and
   run `npx bs-build`, it adds the new block, keeps a non-empty 1.x `buildCommand`, and stops.
4. **Make the page read `config.json`** instead of compiling in the Core address and key. For
   qrwc-svelte projects made with the qsys-qrwc-svelte skill, that's the `brightsign` build mode.
5. Put the access key in `bs-build.local.json`. Add it and `bs-dist/` to `.gitignore`, and remove
   `bsdist/`.
6. **If the presentation used BrightAuthor's keyboard plugin**, copy its `virtualKeyboard/` folder
   into the project and set `bsBuild.virtualKeyboard.source`. See
   [virtual-keyboard.md](virtual-keyboard.md).
7. Run `npm run bs-build`, then follow
   [deployment-flow.md](deployment-flow.md#moving-a-player-that-brightauthorconnected-set-up) for
   the player.
