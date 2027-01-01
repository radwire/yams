<p align="center"><img src="assets/icons/icon.svg" width="128" alt="YAMS icon" /></p>

<h1 align="center">YAMS</h1>

YAMS (Yet Another Minimal Startpage) is a minimal startpage extension. It replaces your startpage with just a clock and your links, grouped however you want them. Each link can have a keyboard shortcut too, so `g` opens GitHub, `y` opens YouTube, and so on.

![YAMS startpage](assets/previews/preview-01.png)

Some stuff it can do:

- Clock with timezone, 12/24 hour, and date if you want it
- Link groups, add/remove/reorder them however you like
- Shortcuts can be more than one key, like `gh`, and the settings panel has its own shortcut too
- Instant shortcuts can focus the page as soon as a new tab opens, so you can type a shortcut right away
- Change the colors, fonts, background, and the brand text or image
- Export and import your settings as JSON

Nothing leaves your browser. Settings are kept in local storage, and that's the only permission it needs.

<br>

## Install

Coming to Firefox Add-ons soon.

You can also use the web version at [radwire.github.io/yams](https://radwire.github.io/yams/). It works in any browser and stores settings in local storage. Set it as your homepage, or point a new tab extension at it, like [New Tab Override](https://addons.mozilla.org/firefox/addon/new-tab-override/) for Firefox or [New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk) for Chrome.

**Note:** Instant shortcuts currently only work in the extension, not in the web version.

For now you have to load it manually:

### Firefox-based

1. Clone the repo: `git clone https://github.com/radwire/yams.git`
2. Open `about:debugging#/runtime/this-firefox` in Firefox
3. Click **Load Temporary Add-on** and pick `manifest.json` from the cloned folder
4. Open a new tab

Temporary add-ons get removed when Firefox restarts, so you'll have to load it again after that.

### Chromium-based

Load it unpacked:

1. Clone the repo: `git clone https://github.com/radwire/yams.git`
2. In the cloned folder, copy the Chromium manifest over the Firefox one: `cp manifest.chrome.json manifest.json`
3. Open `chrome://extensions` and turn on **Developer mode**
4. Click **Load unpacked** and pick the cloned folder
5. Open a new tab

That copy replaces the Firefox manifest in that clone, so use a second clone if you load YAMS in both browsers.

To change things, click **edit** in the bottom right or press `Alt+,`.

If you use the web version with `privacy.resistFingerprinting` enabled, Alt shortcuts will not register. See [this discussion](https://github.com/radwire/yams/discussions/55) for why, and use a Ctrl shortcut instead.

<br>

## Philosophy

YAMS is minimal on purpose. The page exists to show you the time and get you to your links, then get out of the way. A feature fits here if it helps with that. If it gives you a reason to stay on the new tab, it probably doesn't.

Changing a property that already exists is fine. If the edit button color can't be changed and you want to fix that, go ahead. Adding a new kind of customization is where it stops. Things that don't fit here:

- Gradient or image backgrounds
- Font size, margin, or padding settings
- Widgets
- Auto backup
- A music player
- Per-link or per-group colors

Adding an option to turn it off doesn't change that. The page would stay minimal, but the settings wouldn't, and minimal applies to both.

If you want that kind of control over how the page looks, your browser's `userContent.css` can restyle it however you like, without YAMS having to carry those settings.

Everything stays local too. No network requests, and no permissions beyond storage.

<br>

## Contribute

I'm open to pull requests and [issues](https://github.com/radwire/yams/issues). If something's broken or you have an idea, just open one. For feature requests, please check the [Philosophy](#philosophy) section first, it explains what fits YAMS and what doesn't.

<br>

## Screenshots

![YAMS with the settings panel open](assets/previews/preview-02.png)
![YAMS dark mode 01](assets/previews/preview-03.png)
![YAMS dark mode 02](assets/previews/preview-04.png)
![YAMS dark mode 03](assets/previews/preview-05.png)
![YAMS light mode 01](assets/previews/preview-06.png)
![YAMS light mode 02](assets/previews/preview-07.png)

<br>

## License

Copyright (C) 2026 radwire

This project is licensed under the [GNU General Public License v3.0 only](./LICENSE) (GPL-3.0-only). The bundled JetBrains Mono font is under the SIL Open Font License, see [`assets/fonts/FONT-LICENSE.txt`](./assets/fonts/FONT-LICENSE.txt).
