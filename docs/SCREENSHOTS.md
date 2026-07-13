# Screenshots to capture before publishing

The README links to two images that don't exist yet. Both are also what the Chrome Web
Store listing will need, so it's worth shooting them properly once.

## `docs/screenshot-picker.png`

Blur mode on, hovering an element so the outline is visible, with the "Blur mode" pill in
the top-right and at least one thing already blurred. Use a page that makes the value
obvious at a glance — a dashboard with numbers, or an inbox with names.

Don't use real customer data, even blurred. The blur is visual cover, not redaction: the
content stays in the DOM, and a screenshot of a blurred region can still be un-blurred to
a surprising degree. Use a demo account or dummy data.

## `docs/screenshot-popup.png`

The popup open over a page, showing blur mode **on** so the toggle is in its accent state
and the beacon is lit.

## Web Store assets (needed later, not for the GitHub release)

| Asset | Size | Notes |
| --- | --- | --- |
| Store icon | 128×128 | Already have it: `icons/icon-128.png` |
| Screenshots | 1280×800 or 640×400 | 1–5 of them; the first is the one people actually look at |
| Small promo tile | 440×280 | Required |
| Marquee promo tile | 1400×560 | Optional, only used if you're featured |

`icons/icon-512.png` is in the repo as a source for building promo tiles.

## Tips

- Shoot at 2× (a Retina display, or Chrome DevTools device toolbar at DPR 2) and scale
  down. A 1× screenshot of a 1280×800 frame looks soft on the store.
- Use a light page. The blur tint and the dark pill both read better against one.
