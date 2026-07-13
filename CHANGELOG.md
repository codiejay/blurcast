# Changelog

All notable changes to BlurCast are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] — 2026-07-13

First public, open-source release.

### Fixed

- **The extension could not be loaded into Chrome at all.** `manifest.json` pointed every
  icon at an SVG, and Chrome only accepts raster icons. Icons are now PNG at 16/32/48/128.
- **The "Blur mode" pill rendered once per iframe.** With `all_frames: true`, every frame
  drew its own fixed-position pill, so a page with an embedded video showed several — one
  of them apparently misplaced, because it was positioned inside the frame rather than the
  page. The pill is now created only in the top frame.
- **Blurs vanished on re-render.** A blur is a CSS class on a live node, so any React or
  Vue re-render threw it away — mid-presentation. BlurCast now records each blurred
  element's position in the tree and restores the blur via a `MutationObserver`.
- **Inline SVG was never targeted directly.** `SVG` sat in the block-tag list, but inline
  SVG elements report a lowercase `tagName`, so the lookup never matched.
- **Clicks leaked through to the page.** Only `click` was suppressed in picker mode, so
  sites acting on `mousedown` or `pointerdown` still navigated when you tried to blur
  something. Those are now swallowed too.
- **The pill broke on Trusted Types sites.** It's now built with `createElement` rather
  than `innerHTML`, which pages like GitHub and Google reject outright.

### Added

- **A dismiss button on the pill**, because it sits over the page and could cover the very
  thing you were trying to blur. Dismissing it leaves blur mode on.
- **A blur-strength slider** in the popup, 4px to 40px, persisted across sessions.
- **A keyboard shortcut**, <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>, to toggle blur mode.
- **Crosshair cursor** across the page while the picker is on, so the mode is unmistakable.
- **An honest empty state**: the popup now says "Not available on this page" on `chrome://`
  URLs and the Web Store instead of failing silently.
- `prefers-reduced-motion` support throughout.

### Changed

- **Opening the popup turns blur mode on.** Clicking BlurCast and then clicking a second
  button to say "yes, really" was a step for nothing — you opened the extension because
  you want to blur something. The popup is now just the strength slider and Clear all;
  <kbd>Esc</kbd> or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> stops the picker.
  Activation is idempotent, so reopening the popup while it's running won't toggle it off.
- **The pill moved from the bottom-right to the top-right**, out of the way of the page
  content people usually need to reach.
- **New logo** — a frosted pane with redaction bars dissolving from sharp into blur.
- **Dropped two unused permissions.** `scripting` and `host_permissions: <all_urls>` were
  declared but never used. BlurCast now requests only `activeTab` and `storage`, and CI
  fails if that list grows without review.
- Redesigned popup.

### Security

- `scripts/validate.mjs` now fails the build if any shipped file contains a network call,
  holding the code to the "sends nothing, anywhere" promise in `PRIVACY.md`.

[0.2.0]: https://github.com/jamesakpan/blurcast/releases/tag/v0.2.0
