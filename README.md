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

Controls are a single row: slide count, ratio, resolution, file format. Nothing else.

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
- Exports portrait 4:5 (1080 × 1350) or square 1:1 (1080 × 1080) as PNG or JPEG.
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

The page is a **working drawing**, not a landing page with a tool inside it. The
product cuts images, so the interface borrows the drafting table: a title block,
a trim area, crop marks at the corners of the drop plate, and a dimension line
that reads out the real export width under the slides.

**Type**
- *Bricolage Grotesque 700* — one display word ("Split"). Squarish curves, an
  unexpected `p`; a face with character rather than a neutral default.
- *Archivo 400/500* — every other word.
- *IBM Plex Mono 400/500* — every number, dimension and key, because
  measurements should look measured.

**Colour**
Vellum `#F2F0EB`, graphite `#1A1A18`, hairline `#D8D4CB`, and one signal:
vermilion `#C8452B` on trim marks, the dimension line and the primary action. It
means *this is where the cut is*, so it is never used as decoration.

**Structure**
- Asymmetric two-column sheet: a 268px title block, artwork filling the rest.
- The artwork gets the space and the weight, because it is the subject.
- One radius, 2px. The only circle is the 5px status dot.
- No gradients, no glass, no pure black or white, no icon set, no invented stats.

**Motion**
Crop marks pull outward on hover (the corners are handles), a slide settles in
when you page, the dimension line draws itself when the width changes, and the
export button carries a scanning hairline. One View Transition morphs the plate
into the reel. All of it is disabled under `prefers-reduced-motion`.

## Files

```
index.html                     markup + copy
assets/css/styles.css          tokens, layout, motion
assets/js/app.js               UI controller (one state object, three renders)
assets/js/splitter-engine.js   geometry + canvas slicing
assets/js/zip-writer.js        minimal stored-ZIP writer (no library)
assets/fonts/                  self-hosted Instrument Serif, Schibsted Grotesk, Spline Sans Mono
serve.mjs                      optional static server for local review
```

## How the seam stays exact

Every slide is a crop of a single shared rectangle in source pixels, at a single
shared scale. Neighbouring slides therefore share the same coordinate at the cut,
so the right edge of slide *n* is exactly the left edge of slide *n + 1*.
