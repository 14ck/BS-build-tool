# On-screen keyboard

A BrightSign player has no keyboard, so a page with text fields needs an on-screen one.
BrightAuthor:connected adds one through a plugin. bs-build-tool does the same job in its own
`autorun.brs`, so the keyboard works without a presentation.

> **Beta: not yet tested on a player.** Try it on a player with a text field before you deploy.

## How it works

BrightSign players have a built-in `roVirtualKeyboard` object. It shows an HTML keyboard page in
its own layer, on top of your page, and types into whichever field has focus.

BrightAuthor:connected's plugin (`virtualKeyboard.brs`) wraps that object. It needs three things
from the presentation:

| The plugin uses                                    | bs-build's autorun uses                         |
| -------------------------------------------------- | ----------------------------------------------- |
| `keyboard.zip` from the presentation's pool, unzipped on the player | the `virtualKeyboard/` folder, already unzipped, copied to the card |
| the presentation's video mode for the screen size  | `roVideoMode` (the player's current output)    |
| the presentation's monitor orientation             | landscape only, in this beta                     |

Everything else matches the plugin:
- **Creation:** the keyboard is created once the page finishes loading (`load-finished`), so it
  draws on top.
- **Placement:** it's `widthPct` of the screen wide and `heightPct` high, centred at the bottom.
  The plugin's defaults are 80% and 65%.
- **The page:** `SetResource("file:///virtualKeyboard/bsvirtualkb.html")`.
- **Showing and hiding:** `show-event` shows the keyboard, and `hide-event` hides it. The player
  sends these when a text field gains or loses focus.

## Turning it on

1. **Get the keyboard files.** You need the unzipped keyboard folder:

   ```text
   virtualKeyboard/
   ├── bsvirtualkb.html
   ├── bsvirtualkb.json     languages, e.g. { "languages": ["en", "fr"] }
   ├── css/all.css
   └── js/all.js
   ```

   You can get it from any of these:
   - a player or project that already uses BrightAuthor's keyboard plugin: its `virtualKeyboard/`
     folder on the card
   - unzipping `keyboard.zip` from a published presentation
   - building it from BrightSign's repository,
     [brightsign/html-virtual-keyboard](https://github.com/brightsign/html-virtual-keyboard), where
     `presentation/keyboard.zip` is the built copy

2. **Commit it to your project**, for example as `brightsign/virtualKeyboard/`.

3. **Point bs-build at it:**

   ```json
   "virtualKeyboard": { "source": "brightsign/virtualKeyboard" }
   ```

4. Run `bs-build`. It checks that `bsvirtualkb.html` is there, then copies the folder to
   `bs-dist/virtualKeyboard/`.

## Licence

The keyboard belongs to BrightSign, so it isn't included in bs-build-tool. The
[html-virtual-keyboard](https://github.com/brightsign/html-virtual-keyboard) readme says:
- the keyboard code is under the MIT licence
- the caret code by C. F. Wong (Cloudgen) is MIT
- most layout files are WTFPL, unless the file itself says otherwise

The repository has no separate LICENSE file. Keep a copy of the readme's licence notes with the
folder if you commit it.

## Testing it

On a player, with a page that has a text field:

1. Tap the field. The keyboard should slide up at the bottom of the screen.
2. Type. The text should appear in the field. On the Core, check that the value arrived, for
   example in a text control the field is bound to.
3. Tap outside the field. The keyboard should hide.
4. If nothing appears, turn on `inspector` and look at the player's log in the serial console or
   the Diagnostic Web Server. The autorun prints every `roVirtualKeyboardEvent` as
   `keyboard = <reason>`.

## Limits in this beta

- **Landscape only.** The plugin's portrait placement and rotation haven't been ported.
- **One page.** The keyboard is created after the first `load-finished`. If the page reloads, the
  same keyboard is used again.
- **Screen size.** The size comes from the player's video output, not from `bsBuild.output`. When
  the two differ, the keyboard is sized to the output.
