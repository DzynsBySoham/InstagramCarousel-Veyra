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
| **Cream, bone or warm off-white paper** | The house style of the generated landing page, and the loudest tell of all. |
| **A muted "tasteful" accent** | Terracotta, clay, sage, dusty blue: colour chosen to be safe, which reads as colour chosen by nobody. |

The inverse is not "brutalism" or "quirky" — it is **decisions**: a typeface
chosen for a reason, one accent that means something, a layout whose asymmetry
carries information, and copy that only claims what is true.

## 3. What was actually used as the reference

Not a product's design system. The brief was the work designers post on
Pinterest — palette boards, editorial web mock-ups, brand studies — so those
were collected and read for the shared vocabulary rather than any single brand's
tokens. What recurs across them, and what this build does with it:

| Device | How it appears here |
| --- | --- |
| Paper that is actually white | `#FFFFFF` page and plate, `#F1F1F1` reel ground |
| One saturated colour, spent once | cobalt `#1B3BFF`: the primary button |
| Roman type interrupted by italic | *Cut* set in Newsreader italic inside a roman line |
| Tiny uppercase labels, widely tracked | `9.5px / 600 / 0.14em` |
| Hairlines instead of boxes | 44px rows, one rule between |
| Dark chips for choices, not coloured ones | selected setting fills solid ink |
| Real edges, drawn | plate frame, corner registration marks, measure line |
| Tight corners | 2px, deliberately not 8/12/16 |

**A card on white does not need a shadow.** The plate is white on white and is
held by a 1px black frame with four corner marks — the same language as a print
registration sheet. On a warm ground a shadow is forgivable; on pure white it is
the first thing that makes a page look like a template.

## 4. The rules this build follows

1. **No forbidden typeface.** Two faces, each with a stated job (§6).
2. **No gradient, no blur, no glass, no shadow.** A flat page held together by
   rules and space.
3. **Two radii only.** 2px for everything, pill for the setting chips. No third.
4. **One saturated colour.** Cobalt appears on the primary button, the plate
   mark and the active slide tab. Nothing else on the page is chromatic.
5. **Cream is banned.** White or ink; no warm off-white anywhere.
6. **Nothing invented.** Every number on screen is computed from the file you
   dropped: output pixels, per-slide megapixels, estimated bytes.
7. **Honest failure states.** A resolution the image cannot fill is struck
   through, and the upscale warning states the real pixel count.
8. **Real rhythm.** Row heights, the measure line, and the readout are sized by
   what they contain, not by a uniform grid.
9. **Motion is causal.** Things move because something happened, not on a loop.
10. **`prefers-reduced-motion` is a kill switch**, not a suggestion.

## 5. Why this palette

White, black, one cobalt. That is the whole colour decision.

- **`#FFFFFF`, not cream.** Off-white is the tell. Pure white also means a
  photograph dropped onto the plate is the only warm thing on the page, which is
  exactly where attention should go.
- **Ink, not warm black.** `#0A0A0A` for text (19.8:1), `#3A3A3A` behind it
  (11.4:1), `#6B6B6B` for labels (5.33:1). Neutral, so it never tints the work.
- **Cobalt `#1B3BFF`.** Hue 232 — saturated and unmistakably *chosen*, the kind
  of blue a printer would mix, not the dusty slate that reads as safe. White on
  it measures **6.74:1**, so the button passes AA for normal text and not just
  for large. `#1230E0` is the pressed state.
- **The selected state spends no colour.** A chosen setting is solid ink with
  white text — **19.8:1**. If selection were cobalt, the page would have two
  competing blue blobs and the button would stop being the only thing to press.
- **One non-decorative colour.** `#8A4A00` is the upscale warning, and it is
  the only chromatic value on the page besides cobalt. It means something; it is
  never used as styling.

| token | hex | contrast |
| --- | --- | --- |
| paper | `#FFFFFF` | — |
| ink | `#0A0A0A` | 19.8 on paper |
| ink-2 | `#3A3A3A` | 11.4 |
| ink-3 | `#6B6B6B` | 5.33 |
| line / line-2 | `#E6E6E6` / `#D0D0D0` | hairlines only |
| tint / tint-2 | `#F1F1F1` / `#E8E8E8` | reel ground, chips |
| blue / blue-deep | `#1B3BFF` / `#1230E0` | 6.74 white-on |
| amber | `#8A4A00` | upscale warning, nothing else |

## 6. Why these typefaces

Two families, and the contrast between them is the composition.

- **Newsreader 300, plus 300 italic** — the display line and the plate label.
  A low-contrast, high-contrast-in-rhythm editorial serif: at 300 weight and
  `clamp()` 30–54px it is a magazine masthead, not a landing-page headline.
  The h1 reads **One image. _Cut_ into slides.** — *Cut* is italic. That is the
  entire typographic gesture: a roman sentence with one word leaned forward in
  it. No gradient, no colour, no second font needed to make the point.
- **Figtree, variable 300–900** — every control, every micro-label, every
  number. A neutral grotesque with a closed aperture and short descenders,
  chosen because it holds at 9.5px with `0.14em` tracking, which is where most
  geometrics fall apart. Numerals are `tabular-nums` so the readout does not
  jitter as it updates.

Two faces, six woff2 files, 133 KB, self-hosted and subset. Nothing from a font CDN, which
the Content-Security-Policy would block anyway.

## 7. Why the page is shaped this way

The first version of this page failed on a phone: a giant display word in the
top-left ran under the iOS status bar, four boxed control rows read as a
dashboard, and the readout wrapped mid-phrase across three lines.

The rebuild starts from the constraint rather than the composition:

- **It has to work at 320px wide with a notch.** The masthead is 13px, sits
  below `env(safe-area-inset-top)`, and the tallest thing on screen is the
  artwork once there is one. Widest line on the page at 320px is the kicker —
  *Nothing is uploaded ever* — at 173px inside a 284px column, and the footer
  line at 266.8px, both measured with real font metrics rather than estimated.
- **The masthead is three tallies and two words.** Two black bars, one cobalt,
  then *Carousel* on the left and the **DzynsBySoham** mark on the right.

  The mark is the supplied artwork, keyed off its black background to the stroke
  cores, traced to vector and recoloured to the page's ink and cobalt. It ships
  as `assets/mark.svg` (37 KB), so it is resolution-independent and adds no
  raster weight. It is the one printed element on a page of set type, which is
  the point: the identity is a logotype, not a heading.

  Two things were tried and thrown away before this. Setting the mark in a
  Google script face (Great Vibes, Alex Brush, Parisienne, Pinyon) never matched
  — those faces are lighter, wider and less slanted than the reference, and at a
  168px masthead the difference is obvious. Rasterising the artwork and keying it
  on alpha failed differently: the source is a glow-on-black image, so the bloom
  eats the counters and the script turns to mush below 300px.

  The page's typographic idea is one face against another — roman against italic
  in the h1. The mark is deliberately outside that system: it is artwork, not
  typesetting, and trying to fake it with a script face only produced a worse
  version of a logo.
- **Settings are words on hairlines.** Four rows of 44px: a small uppercase
  label, then the options as chips that snap to solid ink when chosen. Targets
  are 34px and each group is one tab stop, with arrow keys and Home/End moving
  inside it — seven counts should not cost seven presses of Tab. At 900px the
  four rows become a two-column grid, which is a layout change, not a re-skin.
- **The readout is two facts and one optional sentence.** `1080 × 1350 px ·
  ~2.3 MB PNG` fits on one line at 320px. The note line only exists when there
  is something honest to disclose — an upscale, or the 8192px cap.
- **The action row is a toolbar, not a footer.** It sits outside `#work` and
  sticks to the bottom edge below 900px, with `env(safe-area-inset-bottom)`
  padding, so the primary action is always under a thumb. The button is
  full-width there and 187px wide on desktop — one solid object on the page.
- **Short viewports get their own rules.** Below 620px tall the subtitle retires,
  the rows tighten, and the artwork shrinks, because a phone in landscape is
  still a phone.

## 8. What was rejected, and why

Four palettes were built and thrown away before this one. Recording them is the
point: each failed for a different reason, and the last two failed for the same
one.

| Version | Palette | Why it went |
| --- | --- | --- |
| Drafting table | vermilion on paper, Bricolage display word | A giant word collided with the status bar and made the page about the typeface |
| Soft paper | `#B4412A` clay on cream | Accent too close to the ground; muddy at label sizes |
| Porcelain | `#3F6B7D` slate on `#FAFAF8` | Clean but cold — read as a product UI, not a designed page |
| Bone | `#9E3D22` terracotta on `#F2EFE6` | **Off-white ground plus a muted accent — the exact signature being avoided** |

- **Warm grounds of any kind.** Cream, bone, porcelain, warm white: all four
  rejected versions had one. The correction is not "a better warm" — it is
  white, and then real colour.
- **Muted, tasteful accents.** Terracotta and slate are chosen to be inoffensive,
  and inoffensive colour is colour with no author.
- **Pills as the default shape.** The reference does this and it is the reason
  its controls look like a settings panel. Only the setting chips are pill; the
  plate, the button and the frame are 2px.
- **A circular icon button.** A 40px disc above the drop target was the last
  circular shape on the page and it read as decoration. The mark is now a 40px
  square on 2px corners.
- **Boxed segmented controls with a solid-black selection.** *Kept* — this was
  rejected once on a warm ground, where it was the loudest thing on the page. On
  white it is a quiet, high-contrast affordance and it is what ships.
- **A specification table.** It restated numbers the readout already gives.
- **Tabs for "Seam check" and "Slides".** One view is enough; the reel is the
  check.
- **A sidebar repeating the controls.** Two places to change one setting is a
  bug, not a feature.
- **JSZip, React, Vite, TypeScript.** The whole tool is three files and a canvas.
  A dependency would be a liability here, not a convenience.

## 9. How it was verified

No headless browser was available in the build sandbox (the shipped Chromium
could not load a modern NSS), so verification was done four ways:

1. **jsdom**, against the real markup and the real scripts, with `fetch`,
   `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `localStorage` and
   `document.cookie` instrumented — 61 UI assertions, 0 runtime errors.
2. **A raster harness** (`@jsquash/png`) that decodes the exported bytes and
   measures the seam: adjacent slides agree to 0.00e+0 px at every tier.
3. **Real font metrics** via `opentype.js` on the shipped woff2 files, to check
   that every line of text fits its column at 320px rather than assuming it.
   `opentype.js` cannot read woff2 directly, so each file is decompressed with
   `wawoff2` first; Figtree is variable, so advances are summed per glyph rather
   than taken from `getAdvanceWidth`. This is how the seven-count row gives
   31.7px targets at 320px (39.3px at 390px).
4. **A token audit** that fails the build on: any cream or warm off-white
   ground, a white ground other than `#FFFFFF`, a chroma outside the declared
   set, a cobalt that is not hue 232, and any accent pair below 4.5:1.

The privacy claim is tested the same way, not asserted in prose: zero attempted
network calls during load, re-crop, ratio change and export; every object URL a
local `blob:`; no cookie, no storage, no service worker.
