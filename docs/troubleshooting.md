# Troubleshooting

## While building

| Message from `bs-build`                                  | Fix                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `Added a "bsBuild" block…` (exit code 1)                 | First run. Fill in `bsBuild.config.coreIp` and run again.                            |
| `coreIp is empty`                                         | Set `bsBuild.config.coreIp`, or set `coreIp` in `bs-build.local.json`.               |
| `The build command failed`                               | The project's build failed; fix the errors above this message. Nothing was written. |
| `dist/index.html is missing or empty`                    | The build didn't write `distDir/index.html`. Check `distDir` and `buildCommand`.     |
| `…already holds files that bs-build-tool didn't write`   | `outDir` points at a folder bs-build didn't make. Use a folder of its own.           |
| `buildCommand runs bs-build again`                       | `buildCommand` calls `bs-build`; point it at the build only.                         |
| Warning: `access key is also compiled into index.html`  | The page's build put the key in. Build the BrightSign version so it reads `config.json`. |
| Warning: `…isn't in .gitignore`                          | Add `bs-build.local.json` and `bs-dist/` to `.gitignore`.                            |

## On the player

| What you see                                       | Likely cause, and fix                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Nothing at all, or the BrightSign splash screen    | The files aren't at the card's root (you copied the `bs-dist` folder itself), or the card isn't FAT32/exFAT. |
| Black screen for the first 10 s                    | Expected: `startDelayMs`. Lower it if the network is ready sooner.                                           |
| Old UI, or a BrightAuthor presentation            | Old files on the card. Format it and copy `bs-dist/` again.                                                  |
| Blank or broken page                               | The player's Chromium is older than the page needs (Tailwind 4 / daisyUI 5 need 111+). Update the BrightSign OS. |
| "Loading config…" (or the page's equivalent) stays | `config.json` is missing from the card's root, or isn't valid JSON.                                         |
| Can't connect to the Core                          | Check `coreIp` against the site, and that the player can reach it: TCP 443 for `wss://`, 80 for `ws://`. Check VLANs and firewalls. Check that QRWC is enabled in Core Manager. |
| Can't connect, and the error mentions certificates or TLS | `insecureHttps` is off, or the `autorun.brs` came from an older tool or was written by hand without `security_params`. Rebuild with `insecureHttps: true`, or install a certificate on the Core that the player trusts. |
| Connection refused with `ws://`                    | Q-SYS 10.5+ only accepts `wss://` by default. Set `secure: true`.                                             |
| Connects, then drops, or controls are missing      | The access key is wrong or doesn't allow those controls. Check `apiKey` and the key's permissions in Core Manager. |
| Layout squashed or cropped                         | `bsBuild.output` doesn't match the player's output resolution, or the page's own design size is wrong.      |
| Keyboard doesn't appear                            | See [virtual-keyboard.md](virtual-keyboard.md#testing-it). Check that `bs-dist/virtualKeyboard/bsvirtualkb.html` is on the card. |
| Touch doesn't work                                 | The touch screen's USB cable, or the screen needs calibrating. The widget already has `mouse_enabled: true`. |

## Debugging on the player

- **Inspector.** Set `"inspector": true`, rebuild and replace `autorun.brs`. Then open
  `chrome://inspect` on a computer on the same network and add `<player-ip>:2999`. You get the
  page's console, network and elements tabs. Turn it off again for production. Not yet tested on a
  player.
- **Log.** The autorun prints every widget event (`reason = …`) and load errors
  (`message = …`). Read them in the player's serial console, or in the log in the Diagnostic Web
  Server (`http://<player-ip>`) if it's turned on.
- **In a browser first.** Serve `bs-dist/` from your computer (for example `npx serve bs-dist`)
  and open it. A wrong `config.json` or a page error shows up there faster than on the player.
