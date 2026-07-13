# Privacy Policy

_Last updated: 13 July 2026_

BlurCast is a browser extension that blurs elements on a page so you can hide them
during a screen share or recording. It is open source — every claim below can be
checked against the code in this repository.

## What BlurCast collects

**Nothing.**

- No analytics, no telemetry, no crash reporting.
- No account, no login, no identifiers.
- No network requests of any kind. BlurCast has no server, and the code contains no
  `fetch`, `XMLHttpRequest`, or `WebSocket` calls. You can verify this by grepping the
  source, or by watching the Network tab with the extension enabled.

## What BlurCast stores

One value, in `chrome.storage.local`, on your own machine:

| Key | Value | Why |
| --- | --- | --- |
| `strength` | A number between 4 and 40 | Your blur-strength slider position, so it persists between sessions |

That's the entire storage footprint. It never leaves your device.

**What BlurCast deliberately does not store:** the pages you visit, the URLs you blur
on, which elements you blurred, page content, or screenshots. Which elements are blurred
lives only in memory, and is discarded when you navigate away or close the tab.

## Permissions, and why each one is needed

| Permission | Why |
| --- | --- |
| `activeTab` | To send the "turn blur mode on" message to the tab you're currently looking at, when you click the toolbar icon or press the keyboard shortcut. Grants access only to that tab, only after you invoke the extension. |
| `storage` | To remember your blur-strength setting. |
| Content script on `<all_urls>` | The extension has to be able to blur an element on whatever page you're presenting, and it cannot know in advance which page that will be. The script only listens for hover and click, and only once you've switched blur mode on. |

Chrome will warn you that BlurCast can "read and change all your data on all websites."
That warning is a consequence of the `<all_urls>` content script and is unavoidable for
an extension that has to work on any page. BlurCast does not read your data, and does
not transmit anything anywhere.

## Third parties

There are none. BlurCast has no dependencies, no bundled libraries, no CDN requests, and
no third-party services.

## Changes

If this policy changes, the change will land in this file with a new date, and the
commit will be visible in the repository's history.

## Contact

Open an issue at https://github.com/jamesakpan/blurcast/issues
