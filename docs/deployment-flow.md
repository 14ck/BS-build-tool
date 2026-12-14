# How the SD-card flow works

A BrightSign player starts by running `autorun.brs` from the root of its SD card. bs-build-tool
writes a short `autorun.brs` that opens your page in a full-screen HTML widget. Nothing else is
needed: no BrightAuthor:connected presentation, no `local-sync.json` and no `pool/` folder.

```text
SD card root                        what it does
├── autorun.brs                     BrightScript the player runs at power-up
├── index.html                      the UI, loaded as file:///index.html
├── config.json                     settings the UI reads when it starts (Core address, key, …)
├── logo.svg, fonts/, …             anything else the build put in dist/
└── virtualKeyboard/                BrightSign's on-screen keyboard (only when it's turned on)
    ├── bsvirtualkb.html
    ├── bsvirtualkb.json
    ├── css/all.css
    └── js/all.js
```

At power-up the player:

1. runs `autorun.brs`, which creates an HTML widget the size of `bsBuild.output`, pointed at
   `file:///index.html`
2. waits `startDelayMs` (10 s by default), so the network is up before the page connects, then shows
   the widget
3. loads `index.html`, which reads `config.json` from the same folder and connects to the Q-SYS
   Core
4. with the keyboard on: creates the keyboard once the page has loaded, and shows it whenever a
   text field has focus

The same build works on every player. Only `config.json` differs, so a different Core or access key
means a new `config.json` and no rebuild.

## Before you start

- **Player OS.** The page runs in the Chromium build that ships with the player's BrightSign OS.
  Tailwind CSS 4 and daisyUI 5 need Chromium 111 or newer, so update older players.
- **A single-file build helps.** If the build inlines its JavaScript and CSS into `index.html` (for
  example with `vite-plugin-singlefile`), the page doesn't depend on relative paths resolving under
  `file:///`. Other files in `dist/` are copied as they are, so `<img src="logo.svg">` still works.
- **The page reads `config.json`.** bs-build only writes the file. The page has to fetch it, for
  example `await fetch('./config.json')`. qrwc-svelte projects made with the qsys-qrwc-svelte
  skill do this in their BrightSign build (`vite build --mode brightsign`).
- **The network.** The player needs to reach the Core: TCP 443 for `wss://`, or TCP 80 for
  `ws://`.

## Build

```bash
npm run bs-build          # runs bsBuild.buildCommand, then writes bs-dist/
npm run bs-build -- -s    # package the existing dist/ without building
```

The report at the end lists:
- every file and its size
- the Core address(es) and whether it uses `wss://` or `ws://`
- whether an access key is set (never the key itself)
- whether self-signed certificates are accepted, plus the screen size, the start delay and the keyboard

**Check the Core address against the site before you copy anything.**

## Prepare the SD card

1. Use a FAT32 or exFAT card. Formatting it first is easiest, because files left over from an old
   presentation can still run (see "Moving a player that BrightAuthor:connected set up").
2. Copy **everything inside** `bs-dist/` to the **root** of the card. Don't copy the `bs-dist`
   folder itself.
3. Eject the card safely, put it in the player and power-cycle the player.

`bs-dist/config.json` can hold the access key. Treat the card and the folder like a password: don't
commit `bs-dist/`, and don't send it around.

## Update a player later

- **New UI:** run `npm run bs-build`, then replace `index.html` (and any assets that changed) on
  the card. Power-cycle the player.
- **New Core address or key:** edit `bsBuild.config` or `bs-build.local.json`, run `bs-build -s`,
  then replace `config.json` on the card. Or edit `config.json` on the card directly. Power-cycle
  the player.
- **New screen size, start delay, keyboard or certificate setting:** run `bs-build`, then replace
  `autorun.brs`. Power-cycle the player.

When in doubt, replace everything: the card holds only the files in `bs-dist/`.

## Moving a player that BrightAuthor:connected set up

A player that runs a BrightAuthor:connected presentation has these files on its card: a large
generated `autorun.brs`, `local-sync.json`, `autoplugins.brs`, a `pool/` folder and so on.
Usually there are setup files too (`setup.json`, `setupCommon.brs`).

- **Start from a freshly formatted card**, or delete every BrightAuthor file from it. A copied
  `autorun.brs` replaces the presentation's, but leftover files can confuse the next person who
  looks at the card.
- **Network settings.** Player setup (static IP, unit name, time zone) is written to the player's
  registry when the setup files run, so it should stay after you swap the card. This hasn't been
  confirmed on a player yet. Check the player's address after the first boot. If the setup didn't
  stay, the player falls back to DHCP, and you'll need to run its setup files once more.
- **Certificate setting.** BrightAuthor:connected applies `ignoreHttpsCertificateErrors` from the
  presentation (`.bpfx`). That setting doesn't carry over. bs-build's `autorun.brs` sets the same
  thing itself (`insecureHttps`, on by default).
- **On-screen keyboard.** The BrightAuthor plugin (`virtualKeyboard.brs`, `keyboard.zip`) doesn't
  carry over either. Turn on `bsBuild.virtualKeyboard`; see [virtual-keyboard.md](virtual-keyboard.md).

## What's still beta

These work in the generated files but haven't been tested on a player:
- the on-screen keyboard
- the inspector
- moving a BrightAuthor-provisioned player

The basic layout, an `autorun.brs` with an HTML widget on `file:///index.html` and a `config.json`
next to it, is what M3's clock-display players already run.
