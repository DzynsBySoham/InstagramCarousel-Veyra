# Carousel splitter — cut one wide image into Instagram slides

One wide image in, edge-matched Instagram slides out. Plain HTML, CSS and
JavaScript: no framework, no build step, no dependencies.

## Run it

Open `index.html` directly, or serve the folder:

```sh
node serve.mjs      # http://localhost:5173
```

## The flow

There is one screen and one action.

1. **Drop** a wide image (or paste with ⌘V, or browse).
2. **Swipe** the reel to check that the joins line up.
3. **Download** the set as one zip, or a single slide.

Four settings, no more: slide count, ratio, resolution, file format.

## Resolution

Slides are not locked to one size. Pick a tier, and the framing stays identical
while the output pixels change:

| Ratio | 1080 | 4K | 8K | Max |
| --- | --- | --- | --- | --- |
| 1:1 | 1080 × 1080 | 3072 × 3072 | 4608 × 4608 | up to the source |
| 3:4 | 1080 × 1440 | 3072 × 4096 | 4608 × 6144 | up to the source |
| 4:5 | 1080 × 1350 | 2304 × 2880 | 3456 × 4320 | up to the source |

**Max** renders every pixel the source can actually supply for the chosen count
and ratio, and never upscales. A tier the image cannot fill is struck through in
the UI and says how many pixels per slide it really has, so a soft export is
never presented as sharp. Output is capped at 8192 px on the long edge, because
browsers will not reliably encode a larger canvas.

On load the tool pre-selects the largest tier your image can genuinely fill.

## What it does

- Splits one wide image into 2–10 slides that line up edge to edge.
- Exports 1:1, 3:4 or 4:5 at any resolution the source can fill, as PNG or JPEG.
- Everything runs in the browser with the canvas API; nothing is uploaded.

## Privacy

The image is never uploaded. There is no server in the path.

- The dropped file is decoded from a local `blob:` URL by the browser itself.
- Cropping happens in canvas `drawImage`, in this tab.
- The ZIP is assembled byte by byte in JavaScript and saved to downloads.
- No cookies, no `localStorage`, no `sessionStorage`, no service worker, no
  analytics, no external links, no third-party requests at all.

This is enforced, not just described. `index.html` ships a Content-Security-Policy
with `connect-src 'none'`, so the browser refuses any `fetch`, `XMLHttpRequest`,
`WebSocket` or `sendBeacon` regardless of what the JavaScript does. The policy
also closes `object-src`, `form-action`, `base-uri` and `frame-src`.

Verified by instrumenting `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`,
`EventSource`, `RTCPeerConnection`, `window.open`, `localStorage`,
`sessionStorage`, `document.cookie` and `navigator.serviceWorker`, then running
the full flow: **zero attempted calls, zero storage writes**, and every object
URL was a local `blob:`.

## Deploying

Any static host. No build command, no output directory, no environment variables.

| Host | Setting |
| --- | --- |
| Vercel | Framework **Other**, build command empty, output directory empty |
| Netlify | Publish directory `.`, build command empty |
| GitHub Pages | Deploy from branch, root |

## Design

White, black, cobalt. The page is a white sheet, the type is the composition,
and exactly one saturated colour exists — `#1B3BFF`, spent on the one button and
nowhere else. No cream, no warm greys, no muted accents.

**Type** — a serif against a grotesque, and that is the whole design.
- *Newsreader 300 + 300 italic* — the display line and the plate label. One word
  (*Cut*) is set in italic inside an otherwise roman sentence; that contrast,
  roman against italic, is the gesture the page is built on.
- *Figtree* (variable 300–900) — everything else: micro-labels at 500 with
  `+0.14em` tracking, buttons at 600, numbers with tabular figures.
- *Great Vibes* — the script half of the masthead lock-up, at one size and
  nowhere else. A third face is a debt; it is paid here by never reusing it.

**The lock-up.** The masthead is the page's one piece of real typesetting:
**Dzyns by** in Figtree 800 / 10.5px, **Soham** in Great Vibes / 24px pulled up
4px and left 5px so the ascender crosses the line above it. Two faces, two
sizes, one overlapping edge — the same idea as roman-against-italic in the h1.
- Two families plus the signature, seven woff2 files, 174 KB. Nothing from a CDN.

**Colour**
Paper is `#FFFFFF` — not cream, not bone, not off-white. Ink is `#0A0A0A`, with
`#3A3A3A` and `#6B6B6B` behind it (5.3:1). Hairlines `#E6E6E6`, tint `#F1F1F1`.
The one chroma is cobalt `#1B3BFF`: white on it is **6.7:1**. A chosen setting is
a black pill with white text (**19.8:1**), so no colour is spent on state.

**Structure**
- Mobile first, one column at 320px, safe-area padding at the top.
- The plate is a white card on white, defined by a 1px black frame. On pure white
  a drop shadow is the lazy way to show a card; a rule is structure.
- Settings are four hairline rows: a small uppercase label, then pills that snap
  to black when chosen. 34px targets, one tab stop per group, arrow keys inside.
- The readout is two facts on one line that fits 320px, plus a note line that only
  appears when there is something honest to disclose.
- Radii are 2px and a full pill. There is no third value.
- The action row is a toolbar pinned to the bottom on a phone, so the button is
  always under a thumb.

**Motion**
The page snaps rather than floats. The plate frame's corner marks pull outward on
hover, a slide steps up as you page, the measure line draws itself when the width
changes, and the primary button carries a sweeping hairline while a ZIP encodes.
All of it is disabled under `prefers-reduced-motion`.

See [DESIGN.md](DESIGN.md) for the reference study, the anti-slop checklist this
design was measured against, and every version that was rejected on the way here.

## Files

```
index.html                     markup + copy
assets/css/styles.css          tokens, layout, motion
assets/js/app.js               UI controller (one state object, three renders)
assets/js/splitter-engine.js   geometry + canvas slicing
assets/js/zip-writer.js        minimal stored-ZIP writer (no library)
assets/fonts/                  self-hosted Newsreader, Figtree and Great Vibes (7 woff2, 174 KB)
serve.mjs                      optional static server for local review
```

## How the seam stays exact

Every slide is a crop of a single shared rectangle in source pixels, at a single
shared scale. Neighbouring slides therefore share the same coordinate at the cut,
so the right edge of slide *n* is exactly the left edge of slide *n + 1*.
