# Design notes

How this interface was arrived at: what the reference tool does, what "AI slop"
actually looks like when you measure it, and why the page is built the way it is.
Written to be read, not to sell.

---

## 1. The reference, honestly assessed

`supaslides.app/tools/instagram-carousel-splitter` is the tool this project
replaces. What it does, and what is worth copying:

| It does this | Verdict |
| --- | --- |
| One wide image in, 2–10 edge-matched slides out | Copy. This is the product. |
| Download the whole set as one ZIP | Copy. Ten separate saves is a chore. |
| Download a single slide | Copy. Sometimes one slide is wrong. |
| Runs in the browser, no signup | Copy, and go further: no upload at all. |
| A row of pill-shaped tabs for every option | Do not copy. |
| Marketing copy wrapped around the tool | Do not copy. |

The functionality is table stakes; the presentation is where it can be better.
Its core virtue is that it is a *tool page*, not a landing page — you arrive,
you drop a file, you leave. That restraint is the thing to beat, not the styling.

## 2. What "AI slop" means here

The phrase is not a vibe. It is a set of specific, recurring decisions that
appear together often enough to be recognisable. This is the checklist the build
was audited against, with the failure each item produces:

| Tell | Why it reads as machine-made |
| --- | --- |
| Inter / Geist / Poppins / DM Sans | The default of every generated page; no point of view. |
| Indigo-to-purple gradients | The single most saturated cliché; hue 200–290 accents. |
| Gradient text on a headline | Decoration standing in for hierarchy. |
| Everything in pills and 24px radii | No decisions about shape, so one radius for all. |
| Centred hero, eyebrow label, three feature cards | A layout template, not a layout. |
| Glassmorphism and backdrop blur | Borrowed depth that says nothing. |
| Icon on top, heading, two lines, repeated three times | Padding dressed as content. |
| Invented statistics ("10× faster!", "trusted by 10,000") | Numbers that were not measured. |
| Emoji as iconography | Cheaper than drawing a mark, and it shows. |
| Symmetric, evenly spaced everything | No rhythm; nothing is more important than anything else. |

The inverse is not "brutalism" or "quirky" — it is **decisions**: a typeface
chosen for a reason, one accent that means something, a layout whose asymmetry
carries information, and copy that only claims what is true.

## 3. The rules this build follows

1. **No forbidden typeface.** Three faces, each with a stated job (§5).
2. **No gradient, no blur, no glass.** Flat surfaces, one shadow per elevation.
3. **One radius family.** 10px for large objects, 6px for small ones. No pills.
4. **One heavy object.** Exactly one solid filled button on the page.
5. **No accent outside its meaning.** Clay means *chosen* or *act*; nothing else.
6. **Nothing invented.** Every number on screen is computed from the file you
   dropped: output pixels, per-slide megapixels, estimated bytes.
7. **Honest failure states.** A resolution the image cannot fill is struck
   through, and the upscale warning states the real pixel count.
8. **Real rhythm.** Row heights, the measure line, and the readout are sized by
   what they contain, not by a uniform grid.
9. **Motion is causal.** Things move because something happened, not on a loop.
10. **`prefers-reduced-motion` is a kill switch**, not a suggestion.

## 4. Why this palette

The subject is photographic: the user's artwork fills the page after they drop
it. A brightly coloured interface would fight it, and a pure-white one would
make the artwork look like a screenshot.

- **Paper `#F7F5F0`** — warm off-white. Reads as a surface, not a screen.
- **Pit `#EAE6DD`** — the only filled area, and it sits *behind* the slides.
  It gives the artwork an edge without drawing a border around it.
- **Ink `#17160F`** — not `#000`. Warm black, one step off absolute, so hairlines
  and text sit in the same family.
- **Clay `#B4412A`** — hue 10°. Red enough to signal action, earthy enough to
  belong on paper. Deliberately far from the 200–290° indigo/violet zone.
  Used three ways only: the selected tint, the status mark, the primary button.

The selected state is a **tint plus a hairline**, never a solid fill. A black
chip in a white row is the heaviest thing on a settings panel, and it pulls the
eye away from the artwork — which is the only thing worth looking at.

## 5. Why these typefaces

- **Gabarito 500/600/700** — headings and control labels. A geometric sans with
  unusually open curves and a warm, slightly rounded finish. It has enough
  character to be a choice and not so much that it becomes the subject. Its
  numerals at small sizes stay legible where a neutral grotesque goes grey.
- **Onest 400/500** — running text. Low contrast, generous x-height, comfortable
  at 13–15px on a phone. Its job is to disappear.
- **Familjen Grotesk 400/500** — numerals only. Drawn with a slightly condensed,
  typewriter-adjacent skeleton that makes `1080 × 1440` look measured. Paired
  with `font-variant-numeric: tabular-nums` so the readout does not jitter as it
  updates.

All three are self-hosted (7 woff2, 120 KB total), subset to Latin, served with
`font-display: swap`. Nothing is fetched from a font CDN — which the
Content-Security-Policy would block anyway.

## 6. Why the page is shaped this way

The first version of this page failed on a phone: a giant display word in the
top-left ran under the iOS status bar, four boxed control rows read as a
dashboard, and the readout wrapped mid-phrase across three lines.

The rebuild starts from the constraint rather than the composition:

- **It has to work at 320px wide with a notch.** The masthead is 13px, sits
  below `env(safe-area-inset-top)`, and the tallest thing on screen is the
  artwork once there is one.
- **Settings are words on hairlines.** Four 40px rows: a small label, then the
  options as bare text that tints when chosen. At 900px the four rows become a
  two-column grid, which is a layout change rather than a re-skin.
- **The readout is two facts and one optional sentence.** `1080 × 1440 px ·
  ~2.4 MB PNG` fits on one line at 320px (measured with the real font metrics,
  not estimated). The note line only exists when there is something honest to
  disclose — an upscale or the 8192px cap.
- **The primary button is pinned to the bottom of the column** with `margin-top:
  auto`, so it is reachable with a thumb and never below the fold.

## 7. What was rejected, and why

- **A giant display word.** Collides with the status bar, reads as shouting, and
  makes the page about the typeface instead of the image.
- **Boxed segmented controls with a solid-black selection.** Turns the settings
  into the loudest element on the page.
- **A specification table.** It restated numbers the readout already gives.
- **Tabs for "Seam check" and "Slides".** One view is enough; the reel is the
  check.
- **A sidebar repeating the controls.** Two places to change one setting is a
  bug, not a feature.
- **JSZip, React, Vite, TypeScript.** The whole tool is three files and a canvas.
  A dependency would be a liability here, not a convenience.

## 8. How it was verified

No headless browser was available in the build sandbox (the shipped Chromium
could not load a modern NSS), so verification was done three ways:

1. **jsdom**, against the real markup and the real scripts, with `fetch`,
   `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `localStorage` and
   `document.cookie` instrumented — 59 UI assertions, 0 runtime errors.
2. **A raster harness** (`@jsquash/png`) that decodes the exported bytes and
   measures the seam: adjacent slides agree to 0.00e+0 px at every tier.
3. **Real font metrics** via `opentype.js` on the shipped woff2 files, to check
   that every line of text fits its column at 320px rather than assuming it.

The privacy claim is tested the same way, not asserted in prose: zero attempted
network calls during load, re-crop, ratio change and export; every object URL a
local `blob:`; no cookie, no storage, no service worker.
