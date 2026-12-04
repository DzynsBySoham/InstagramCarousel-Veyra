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

## How the seam stays exact

Every slide is a crop of a single shared rectangle in source pixels, at a single
shared scale. Neighbouring slides therefore share the same coordinate at the cut,
so the right edge of slide *n* is exactly the left edge of slide *n + 1*.
