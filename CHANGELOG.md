# Changelog

## 2.0.0-beta.0

A new way to deploy: `bs-build` writes the files for the root of a BrightSign SD card, so the
player no longer needs a BrightAuthor:connected presentation. See
[docs/deployment-flow.md](docs/deployment-flow.md).

### Breaking

- **The pool-file swap is gone.** 1.x copied `dist/index.html` to `bsdist/<newfile>` to replace the
  page inside a published presentation. Stay on `bs-build-tool@^1` for that.
- **Settings moved** from `"config"` (`filename`, `newfile`, `buildCommand`) to `"bsBuild"` in
  `package.json`. On first run, `bs-build` adds the block and stops so you can fill it in. It
  keeps a 1.x `buildCommand` if one was set.
- **Output folder** renamed from `bsdist/` to `bs-dist/` (`bsBuild.outDir`). It's emptied on every
  run, but only if it's empty or bs-build made it.
- **`buildCommand` now runs.** 1.x read it but never ran it. A failed build stops before anything is
  written. `--skip-build`/`-s` still skips it.

### New

- Writes `autorun.brs`, which shows `file:///index.html` full screen. You set the output size
  (`output`) and the start delay (`startDelayMs`).
- `security_params: { insecure_https_enabled: true }` in the autorun, so the player accepts the
  Q-SYS Core's self-signed certificate. It's on by default (`insecureHttps`). Settings in a
  BrightAuthor `.bpfx` never reach a custom autorun.
- Writes `config.json` from `bsBuild.config`, with `bs-build.local.json` merged over it for secrets
  such as the access key. The key is never printed. There are warnings when the key is also
  compiled into `index.html`, sits in `package.json`, or isn't covered by `.gitignore`.
- Copies every file from `dist/`, not just `index.html`: images, fonts, subfolders.
- On-screen keyboard (`virtualKeyboard`): BrightSign's `virtualKeyboard.brs` plugin, ported so it
  works without BrightAuthor:connected.
- `inspector` turns on Chrome DevTools on port 2999.
- Checks every setting and reports all the problems at once. `--help` and `--version`.
- Tests: `npm test`.

### Not tested on a player yet

- The on-screen keyboard.
- `inspector` (`enable_web_inspector` and `inspector_server`).
- Moving a player that BrightAuthor:connected set up over to this flow.

## 1.0.1

- Copies `dist/<filename>` to `bsdist/<newfile>` (a BrightAuthor pool file name).
