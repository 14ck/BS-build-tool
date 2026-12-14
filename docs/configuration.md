# Configuration

Settings live in `package.json` under `"bsBuild"`. On first run, `bs-build` adds this block and
stops:

```json
"bsBuild": {
  "buildCommand": "npm run build",
  "distDir": "dist",
  "outDir": "bs-dist",
  "output": { "width": 1920, "height": 1080 },
  "startDelayMs": 10000,
  "virtualKeyboard": false,
  "inspector": false,
  "insecureHttps": true,
  "config": { "coreIp": "", "redundantCoreIp": "", "secure": true }
}
```

Every setting is checked before the build runs, and all the problems are listed at once. A key the
tool doesn't know gets a warning, which catches typos.

## Settings

### `buildCommand`: string, default `"<pm> run build"`

Runs through the shell before anything is copied. On first run, `<pm>` is `pnpm`, `yarn` or `npm`,
depending on the project's lockfile. It's `""` when there's no `build` script.

- If the command fails, `bs-build` stops and writes nothing.
- `""` skips the build, and so does `bs-build --skip-build` (`-s`).
- Don't point it at `bs-build` itself; that's refused.

For a qrwc-svelte project with a BrightSign mode: `"pnpm check && pnpm build:brightsign"`.

### `distDir`: string, default `"dist"`

The folder the build writes. It must contain `index.html`. Every file in it is copied, subfolders
included. The exceptions:
- `config.json` and `autorun.brs`: bs-build writes its own, and there's a warning. A `config.json`
  usually comes from a dev copy in `public/`.
- `virtualKeyboard/`, when the keyboard is on: the keyboard comes from `virtualKeyboard.source`.

### `outDir`: string, default `"bs-dist"`

The folder bs-build writes. It's deleted and rewritten on every run. Safety rules:
- It must be inside the project, and separate from `distDir`.
- It can't be or contain `src`, `public`, `node_modules` or `.git`.
- If it already exists, bs-build only deletes it when it's empty or holds an `autorun.brs` that
  bs-build generated. Any other folder is left alone, and you get an error.

Add it to `.gitignore`: its `config.json` can hold the access key.

### `output`: `{ "width": number, "height": number }`, default `1920 × 1080`

The size of the HTML widget, in pixels. Set it to the player's video output resolution, for
example `3840 × 2160` for a 4K output. Your page decides how its own layout fits that space. For
example, the clock display draws at 1920×540 and scales to fill the widget.

### `startDelayMs`: number, default `10000`

How long the autorun waits before showing the page. The page loads during the wait. The delay
gives the network time to come up, so the first connection to the Core doesn't fail. `0` shows it
straight away.

### `config`: object, default `{ "coreIp": "", "redundantCoreIp": "", "secure": true }`

Written to `outDir/config.json`, with `bs-build.local.json` merged over it (see below).

| Key               | Type    | Checked                     | Used by qrwc-svelte UIs as                                   |
| ----------------- | ------- | --------------------------- | ------------------------------------------------------------ |
| `coreIp`          | string  | required, not empty         | the Core's IP address or host name                           |
| `redundantCoreIp` | string  | if present                  | the second Core of a redundant pair (`""` for none)          |
| `secure`          | boolean | if present                  | `true`: `wss://` on 443 (Q-SYS 10.5+); `false`: `ws://` on 80 |
| `apiKey`          | string  | if present                  | the QRC access key from Core Manager                         |
| anything else     | any     | no                          | passed through for the page to use                           |

Extra keys let one tool serve other apps. For example, the clock display reads
`clockDisplayComponent`, `logoPath`, `screenWidth` and `screenHeight`.

### `insecureHttps`: boolean, default `true`

Adds `security_params: { insecure_https_enabled: true }` to the HTML widget in `autorun.brs`.

- **Why it's on.** A Q-SYS Core serves a self-signed certificate. Without this setting, the
  player's browser rejects the `wss://` connection, and the UI never connects.
- **Why the autorun has to set it.** BrightAuthor:connected turns the same thing on from the
  presentation (`ignoreHttpsCertificateErrors` in the `.bpfx`). That setting is applied by
  BrightAuthor's own generated autorun. A custom `autorun.brs` like this one never gets it. M3's
  clock-display players hit exactly this problem.
- **The trade-off.** The player accepts any certificate, so it can't tell the real Core from
  something pretending to be it. BrightSign's documentation calls the setting unsuitable for
  production. On a closed AV control network that's usually acceptable. Where it isn't, install a
  certificate on the Core that the player trusts, then set `insecureHttps` to `false`.
- It makes no difference with `secure: false` (`ws://`).

### `virtualKeyboard`: `false` or object, default `false`

Adds BrightSign's on-screen keyboard. See [virtual-keyboard.md](virtual-keyboard.md).

```json
"virtualKeyboard": { "source": "brightsign/virtualKeyboard", "widthPct": 80, "heightPct": 65 }
```

| Key         | Default  | Meaning                                                                    |
| ----------- | -------- | -------------------------------------------------------------------------- |
| `source`    | required | Project folder holding `bsvirtualkb.html`, `bsvirtualkb.json`, `css/`, `js/` |
| `widthPct`  | `80`     | Keyboard width, as a percentage of the video output's width (10–100)        |
| `heightPct` | `65`     | Keyboard height, as a percentage of the video output's height (10–100)      |

### `inspector`: boolean, default `false`

Turns on Chrome DevTools for the page:
- The autorun writes the `html` registry key `enable_web_inspector`.
- It adds `inspector_server: { port: 2999 }` to the widget.

From a computer on the same network, open `chrome://inspect`, add `<player-ip>:2999` as a target,
and inspect the page. Turn it off for production. Not yet tested on a player.

## `bs-build.local.json`

An optional JSON object in the project folder. It holds secrets and settings for one machine, and
is merged over `bsBuild.config` one level deep:

```json
{ "apiKey": "…" }
```

- **Keep it out of git.** Add `bs-build.local.json` to `.gitignore`. bs-build warns if git would
  track it.
- **The key is never printed.** bs-build only says whether a key is set.
- **More warnings.** bs-build also warns when the key:
  - sits in `package.json` instead of this file
  - is also compiled into `index.html`, which means the page's build put it there; build the
    BrightSign version so it reads the key from `config.json` only
  - ends up in an `outDir` that git would track

## The generated `autorun.brs`

It's based on the clock-display autorun and rewritten on every run. Don't edit it by hand; change
`bsBuild` instead. It has CRLF line endings and starts with a `' Generated by bs-build-tool` line,
which is how bs-build recognises an `outDir` it made.

| Part                                              | Always | Controlled by     |
| ------------------------------------------------- | ------ | ----------------- |
| `html` registry `overlay-scrollbar` = `1`          | yes    |                   |
| `roHtmlWidget` on `file:///index.html`, `mouse_enabled: true` (touch) | yes |       |
| `roRectangle` size                                 | yes    | `output`          |
| `sleep()` before `Show()`                          | yes    | `startDelayMs`    |
| `security_params: { insecure_https_enabled: true }`| default | `insecureHttps`  |
| `enable_web_inspector` + `inspector_server: { port: 2999 }` | no | `inspector`  |
| `roVirtualKeyboard` created on `load-finished`, shown and hidden on `roVirtualKeyboardEvent` | no | `virtualKeyboard` |
| Event loop that prints widget events and load errors to the player's log | yes | |

The clock display's original autorun also wrote the `html` registry key `enable-virtual-keyboard`.
bs-build leaves it out: nothing showed that it does anything, and the keyboard is done with
`roVirtualKeyboard` instead.
