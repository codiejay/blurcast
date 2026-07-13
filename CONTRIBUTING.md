# Contributing to BlurCast

Thanks for taking the time. BlurCast is deliberately tiny — no build step, no
dependencies, no framework — and the goal is to keep it that way.

## Running it locally

1. Clone the repo.
2. Go to `chrome://extensions` and switch on **Developer mode**.
3. **Load unpacked** → select the repo folder.
4. Edit a file, then hit the **reload** icon on the BlurCast card.

Changes to `content.js` or `content.css` also need a refresh of the page you're testing
on — Chrome doesn't re-inject content scripts into already-open tabs.

## Checks

```sh
npm run check     # syntax-checks every JS file and validates manifest.json
npm run build     # produces dist/blurcast-<version>.zip for the Web Store
```

Both run in CI on every PR. There are no dependencies to install — `npm run check`
shells out to Node's own `--check` and a small validation script. If you add a
dependency, expect to be asked why.

## Testing a change

There's no test runner (yet — see below), so changes get tested by hand. Please check
your change against at least these, since they're where extensions usually break:

- **A framework app that re-renders** (Gmail, Linear, GitHub) — blur something, then
  trigger a re-render. The blur must survive.
- **A page with iframes** (any article with an embedded YouTube video) — the "Blur mode"
  pill must appear exactly once, in the top-right of the page, not inside the iframe.
- **A page enforcing Trusted Types** (github.com) — the pill must still render. This is
  why the HUD is built with `createElement` and not `innerHTML`.
- **A `chrome://` page** — the popup must say "Not available on this page" rather than
  silently doing nothing.
- **Dark and light pages** — the blur tint should read as "intentionally obscured" on
  both.

If you're adding a genuinely new behaviour and want to add a test harness for it, open
an issue first so we can talk about what it should look like.

## Style

Match what's there. Specifically:

- Vanilla JS, no transpilation, no bundler.
- Every injected CSS selector is prefixed with `blurcast-` and every declaration is
  `!important` — content scripts fight the host page's stylesheet, and lose otherwise.
- Comments explain **why**, not what. If a line is defensive against a specific real
  failure (a Trusted Types page, a transformed `<body>`), say which one.

## Pull requests

- One concern per PR. A logo tweak and a targeting-heuristic fix are two PRs.
- Describe what you tested, on which sites. "Tested on Gmail and a page with an embedded
  YouTube iframe" is worth more than "works for me".
- If you change permissions in `manifest.json`, explain why in the PR body. Permission
  creep is the fastest way for a privacy tool to lose trust, so those get scrutinised.

## Reporting bugs

Include the **site** it happened on, since almost every extension bug is site-specific.
If you can't share the site, a minimal reproduction on a public page is the next best
thing.

## Code of Conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).
