<div align="center">

<img src="icons/icon-128.png" width="88" height="88" alt="BlurCast">

# BlurCast

**Blur anything on a page with a click.**

[![License: MIT](https://img.shields.io/badge/License-MIT-4f83ff.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4f83ff.svg)](manifest.json)
[![CI](https://github.com/codiejay/blurcast/actions/workflows/ci.yml/badge.svg)](https://github.com/codiejay/blurcast/actions/workflows/ci.yml)

</div>

---

For when you're about to share your screen and the dashboard is full of real numbers.

![BlurCast blurring balances and transaction amounts on a dashboard](docs/screenshot-picker.png)

Click the icon and blur mode is on. Hover what you want gone, click it. Click again to bring it back. `Esc` when you're done.

Blurs stay after you exit, so you can keep clicking around the page normally.

## Install

Not on the Chrome Web Store yet.

```sh
git clone https://github.com/codiejay/blurcast.git
```

Then `chrome://extensions` → turn on Developer mode → **Load unpacked** → pick the folder.

## Controls

![The popup](docs/screenshot-popup.png)

`Alt+Shift+B` toggles blur mode. `Esc` exits. The slider sets how hard the blur is, and **Clear all blurs** wipes them.

## Heads up

It's a blur, not redaction. The text is still sitting in the DOM. Fine for a screen share, a demo, a recording. Useless against someone at your keyboard.

Blurs reset on reload. Nothing is saved anywhere.

## Privacy

No tracking, no network calls, no accounts. Two permissions: `activeTab`, and `storage` for the blur strength slider. That's it. [Details](PRIVACY.md).

## Contributing

PRs welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers running it locally and what to test.

MIT.
