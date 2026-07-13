## What does this change?

<!-- One or two sentences. Link the issue if there is one. -->

## Why?

<!-- What was broken or missing. -->

## How did you test it?

<!-- Extensions break in site-specific ways, so "which sites" matters more than "did it
     compile". Tick what you actually checked. -->

- [ ] A framework app that re-renders (Gmail / Linear / GitHub) — blurs survived a re-render
- [ ] A page with iframes — the "Blur mode" pill appeared exactly once, in the top-right
- [ ] A page enforcing Trusted Types (github.com) — the pill still rendered
- [ ] A `chrome://` page — the popup said "Not available on this page"
- [ ] `npm run check` passes

Sites tested:

## Permissions

- [ ] This PR does not change `permissions` or `host_permissions` in `manifest.json`

<!-- If it does, delete the line above and explain why the new permission is necessary.
     Permission creep is the fastest way for a privacy tool to lose trust, so these get
     extra scrutiny. -->
