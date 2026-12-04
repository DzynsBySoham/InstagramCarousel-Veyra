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

Soft paper, one dark object. The image you are cutting is the only thing on the
page with weight, so everything else has to get out of its way: words on
hairlines instead of boxes, one filled surface instead of four, and a single
solid button that is impossible to miss.

**Type** — three faces, each with one job.
- *Gabarito 500/600/700* — every heading and every control label. A warm
  geometric with generous curves; personality without shouting.
- *Onest 400/500* — running text. Almost invisible, which is the job.
- *Familjen Grotesk 400/500* — numerals only, in the readout and the measure
  line, with `tabular-nums` so the numbers stop shifting as they change.

**Colour**
Paper `#F7F5F0`, plate `#FFFFFF`, and exactly one filled surface: the pit
`#EAE6DD` the slides sit in. Ink `#17160F` for text, two greys behind it.
The accent is clay `#B4412A`, used for the selected state as a soft tint
(`#F3E4DE` + a hairline), for the status mark, and as the fill of the one
primary button. Vermilion is not used as decoration anywhere else.

**Structure**
- Mobile first. One column at 320px, and the column is the product.
- The masthead is 13px and sits below `env(safe-area-inset-top)`, so nothing
  collides with the status bar on a notched phone.
- Settings are four 40px rows: a label, then bare words that tint when chosen.
  No segmented control, no black selected chip, no box inside a box.
- Below them, one line of real numbers, then the actions. The primary button is
  pinned to the bottom of the column, so it never falls below the fold.
- Radii: 10px on the plate, pit and primary button; 6px on slides and chips.
  Nothing is pill-shaped.
- No gradients, no glass, no blur, no icon set, no invented statistics.

**Motion**
Short and causal. The plate's corner ticks pull outward when you point at it, a
slide settles as you page, the measure line draws itself when the width changes,
and the primary button carries a hairline sweep while an export is encoding.
One View Transition morphs the plate into the reel. Everything is disabled under
`prefers-reduced-motion`.

See [DESIGN.md](DESIGN.md) for the reference study, the anti-slop checklist this
design was measured against, and the reasoning behind the choices above.

## Files

```
index.html                     markup + copy
assets/css/styles.css          tokens, layout, motion
assets/js/app.js               UI controller (one state object, three renders)
assets/js/splitter-engine.js   geometry + canvas slicing
assets/js/zip-writer.js        minimal stored-ZIP writer (no library)
assets/fonts/                  self-hosted Gabarito, Onest, Familjen Grotesk (7 woff2)
serve.mjs                      optional static server for local review
```

## How the seam stays exact

Every slide is a crop of a single shared rectangle in source pixels, at a single
shared scale. Neighbouring slides therefore share the same coordinate at the cut,
so the right edge of slide *n* is exactly the left edge of slide *n + 1*.
