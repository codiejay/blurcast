<div align="center">

<img src="icons/icon-128.png" width="88" height="88" alt="BlurCast">

# BlurCast

**Click to blur anything on a page.** Built for screen shares, demos and recordings.

[![License: MIT](https://img.shields.io/badge/License-MIT-4f83ff.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4f83ff.svg)](manifest.json)
[![CI](https://github.com/jamesakpan/blurcast/actions/workflows/ci.yml/badge.svg)](https://github.com/jamesakpan/blurcast/actions/workflows/ci.yml)

</div>

---

You're about to share your screen. Your inbox has client names in it, the dashboard
is showing real revenue, and the test account you meant to use is not the one you're
logged into. BlurCast lets you point at those things and hide them — in about three
seconds, without editing anything or opening a second browser profile.

Click the BlurCast icon and blur mode is on — no second button to press. Hover to see
exactly what will be hidden, click to blur it, click again to bring it back.

![BlurCast blurring account balances, counterparties and transaction amounts on a treasury dashboard](docs/screenshot-picker.png)

Account balances, counterparty names and transaction amounts — hidden. The category
tags, the dates and the chart shape are all still there, so the page still makes sense
to the people you're presenting to. The row under the cursor is highlighted: that's what
the next click will blur.

<details>
<summary><b>The popup</b></summary>

![The BlurCast popup, showing the blur-strength slider and Clear all blurs](docs/screenshot-popup.png)

Opening BlurCast turns blur mode on, so there's no toggle to hunt for — just the
strength slider and a way to clear everything. <kbd>Esc</kbd> stops the picker and
leaves your blurs in place.

</details>

## Install

BlurCast isn't on the Chrome Web Store yet. To run it from source:

1. Clone the repo: `git clone https://github.com/jamesakpan/blurcast.git`
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and select the cloned folder.
4. Pin BlurCast to your toolbar so you can reach it mid-call.

It works in any Chromium browser with Manifest V3 support — Chrome, Edge, Brave, Arc.

## Use it

| Action | How |
| --- | --- |
| Start blurring | Click the toolbar icon. Opening BlurCast turns blur mode on — that's the whole gesture. |
| Blur an element | Hover it (you'll see an outline), then click |
| Unblur an element | Click it again |
| Adjust blur strength | Drag the slider in the popup, 4px to 40px |
| Remove every blur | **Clear all blurs** in the popup |
| Dismiss the "Blur mode" pill | Click its **×**. Blur mode stays on — you're only hiding the indicator, in case it's covering something. |
| Stop picking | <kbd>Esc</kbd>, or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> |

Blurs **stay applied once you stop picking**, which is the normal flow: blur what you
need, press <kbd>Esc</kbd> so your clicks reach the page again, then present.

## How it works

Three small files, no build step, no dependencies, no framework.

- **`content.js`** runs in every frame. It handles hover and click, and does the DOM
  work. When you hover, `resolveSmartTarget()` walks up from the node under your
  cursor toward the nearest meaningful block — so clicking a name inside a table row
  blurs the whole cell rather than a bare `<span>`.
- **`background.js`** is the service worker. It owns the per-tab on/off state and the
  toolbar badge. Nothing it knows survives a page navigation.
- **`popup.js`** is a thin remote — it just sends messages and renders state.

A blur is a single CSS class (`.blurcast-blurred`) applying `filter: blur()`. Because
that's just a class on a live node, a React or Vue re-render would normally throw it
away and un-blur your content mid-presentation. So BlurCast records each blurred
element's position in the tree and uses a `MutationObserver` to put the blur back when
an equivalent node reappears.

## Privacy

BlurCast collects nothing, sends nothing, and stores nothing about the pages you visit.
The only thing it persists is your blur-strength slider value. See [PRIVACY.md](PRIVACY.md).

It requests exactly two permissions — `activeTab` and `storage` — plus a content script
on all sites, which it needs because it can't know in advance which page you'll want to
blur.

## Known limitations

Worth being straight about these:

- **This is visual cover, not redaction.** The content is still in the DOM. Anyone with
  access to your machine can select, copy, or inspect it. BlurCast hides things from a
  camera, a recording, or a room full of people — not from an attacker at your keyboard.
- **Blurs don't survive a page navigation.** By design: nothing is persisted.
- **Chrome's own pages are off-limits.** `chrome://` URLs and the Web Store can't run
  content scripts, so the popup will tell you it's unavailable there.
- **Some `position: fixed` layouts shift slightly when blurred.** `filter` creates a new
  containing block, so a fixed-position child of a blurred element becomes relative to it.

## Contributing

Issues and PRs are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for how to run and
test it locally. Good first issues are tagged
[`good first issue`](https://github.com/jamesakpan/blurcast/labels/good%20first%20issue).

## License

[MIT](LICENSE) © James Akpan
