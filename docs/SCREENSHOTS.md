# Screenshots

`screenshot-picker.png` and `screenshot-popup.png` (both 1280×800) are what the README
shows. They double as Chrome Web Store listing assets, which want exactly that size.

## What they are

Real BlurCast UI — rendered from the actual `content.css` and `popup.css` — over a
**fabricated** treasury dashboard ("Ledgerline"). Every company name, balance and
transaction in them is invented.

That's deliberate. The blur is visual cover, not redaction: the content stays in the DOM,
and a blurred region in a published screenshot can be recovered to a surprising degree.
So the demo page is fake, and no real data goes near a screenshot that ends up on a
GitHub README or a store listing.

If you'd rather ship a genuine capture, take one of BlurCast running on a **demo account
with dummy data** — never a real one.

## Regenerating them

They're rendered from a standalone HTML harness, not captured by hand, so they can be
rebuilt whenever the UI changes:

1. Build a demo page that links `content.css` and hard-codes the `blurcast-blurred`,
   `blurcast-hover` and `blurcast-hud` classes onto the markup you want to show.
2. Serve the folder (`python3 -m http.server`) and screenshot it with headless Chrome at
   `--force-device-scale-factor=2 --window-size=1280,800`, then downscale to 1280×800 —
   a 1× capture looks soft on the store.
3. For the popup shot, render `popup.html` with the `chrome.*` APIs stubbed (it calls
   `chrome.tabs`, `chrome.runtime` and `chrome.storage` on load and will throw
   otherwise), then composite it into the top-right of the page shot.

## Web Store assets still needed

| Asset | Size | Status |
| --- | --- | --- |
| Store icon | 128×128 | ✅ `icons/icon-128.png` |
| Screenshots | 1280×800 | ✅ the two above |
| Small promo tile | 440×280 | ❌ required — build from `icons/icon-512.png` |
| Marquee promo tile | 1400×560 | ❌ optional, only used if you get featured |
