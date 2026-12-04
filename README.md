# Veyra — Instagram carousel splitter

One wide image in, edge-matched Instagram slides out. Plain HTML, CSS and
JavaScript: no framework, no build step, no dependencies at runtime.

## Run it

Open `index.html` directly, or serve the folder:

```sh
npm run dev     # node serve.mjs  → http://localhost:5173
```

## What it does

- Splits one wide image into 2–10 slides that line up edge to edge.
- Exports portrait 4:5 (1080 × 1350) or square 1:1 (1080 × 1080) as PNG or JPEG.
- Downloads a single slide or the whole set as a numbered ZIP.
- Everything runs in the browser with the canvas API; nothing is uploaded.

## Files

```
index.html                 markup + copy
assets/css/styles.css      design tokens and all styles
assets/js/app.js           UI controller
assets/js/splitter-engine.js   geometry + canvas slicing
assets/js/zip-writer.js    minimal stored-ZIP writer (no library)
assets/fonts/              self-hosted Instrument Serif, Schibsted Grotesk, Spline Sans Mono
serve.mjs                  optional static server for local review
```

## Privacy

The image is never uploaded. There is no server in the path.

- The dropped file is decoded from a local `blob:` URL by the browser itself.
- Cropping and resizing happen in canvas `drawImage`, in this tab.
- The ZIP is assembled byte by byte in JavaScript and saved to downloads.
- No cookies, no `localStorage`, no `sessionStorage`, no service worker, no analytics.
- The only external URL in the page is a plain link to instagram.com that a user
  would have to click.

This is also enforced, not just described: `index.html` ships a
Content-Security-Policy with `connect-src 'none'`, so the browser refuses any
`fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon` regardless of what the
JavaScript does. The policy also closes `object-src`, `form-action`, `base-uri`
and `frame-src`.

Verified by instrumenting `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`,
`EventSource`, `RTCPeerConnection`, `window.open`, `localStorage`,
`sessionStorage`, `document.cookie` and `navigator.serviceWorker`, then running
the full pipeline (load, re-crop at 2/4/7/10 slides, both ratios, both formats,
single export and ZIP export): zero attempted calls, zero storage writes, and
every object URL was a local `blob:`.

## Deploying

Any static host. No build command, no output directory, no environment variables.

| Host | Setting |
| --- | --- |
| Vercel | Framework **Other**, build command empty, output directory empty |
| Netlify | Publish directory `.`, build command empty |
| GitHub Pages | Deploy from branch, root |

## Motion

One easing family, a 120 / 200 / 420 ms duration scale, and only state that
needs explaining is animated: the tool settling on load, the preview sliding in
the direction you paged, cut lines settling when the slide count changes, and the
progress bar during an export. Everything is disabled under
`prefers-reduced-motion`.

## How the seam stays exact

Every slide is a crop of a single shared rectangle in source pixels, at a single
shared scale. Neighbouring slides therefore share the same coordinate at the cut,
so the right edge of slide *n* is exactly the left edge of slide *n + 1*.
