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

## 3. What was actually used as the reference

Not a product's design system. The brief was the work designers post on
Pinterest — palette boards, editorial web mock-ups, brand studies — so those
were collected and read for the shared vocabulary rather than any single brand's
tokens. What recurs across them:

| Device | How it appears here |
| --- | --- |
| Warm paper ground, never `#FFF` | `#F2EFE6` page, `#FBFAF6` plate |
| One high-contrast serif for the big line only | Fraunces 300, three places |
| Tiny uppercase labels, widely tracked | `9.5px / 600 / 0.13em` |
| Hairlines instead of boxes | 40–46px rows, one rule between |
| Neutral chips for choices | selected pill fills with ink, not colour |
| Generous negative space | `clamp()` padding, 15ch measure |
| One muted accent, almost nowhere | terracotta: one button, one mark |
| Soft geometry, no sharp corners | 14 / 8 / pill |

## 4. The rules this build follows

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

## 5. Why this palette

The reference point is not a product's design system. It is the kind of work
designers post and collect on Pinterest: palette boards, editorial web mock-ups,
brand studies. Read a few dozen of them and the shared vocabulary is obvious.

- **Warm paper, never screen white.** Bone and cream, not `#FFF`. The boards are
  photographed on paper, and a warm ground makes photographs sit in the page
  instead of on top of it.
- **Near-black text with a warm bias**, not pure black. `#2A2723`, so the ink and
  the paper belong to the same family.
- **One muted accent, used almost nowhere.** Terracotta at hue 13, deep enough to
  carry white text (6.4:1) and quiet enough to sit on cream without shouting.
- **Tiny uppercase, widely tracked labels.** `9.5px / 600 / 0.13em`. This single
  device does more to make a layout read as *designed* than any other, and it
  costs nothing.
- **Generous air, few rules.** The gap does the separating work; hairline borders
  appear only where two things would otherwise merge.

Concretely: paper `#F2EFE6`, plate `#FBFAF6`, pit `#E9E4D6`, ink `#2A2723`,
neutral `#655F56`, terracotta `#9E3D22`. Every pair measured: the quietest grey
clears 4.5:1 on all three surfaces, white on terracotta is 6.4:1.

**Two earlier attempts, both rejected by the person using it.** The first was a
warm clay `#B4412A` on cream — too close to the paper, muddy at label sizes. The
second was a cool slate `#3F6B7D` on porcelain — clean, but cold, and it read as
a product UI rather than a designed page. Warm paper with one deep terracotta is
the version that carries both.

The selected state is a **neutral chip**, not a colour tint, so the accent is
spent entirely on the one action. A coloured control row competes with the
artwork, which is the only thing on the page worth looking at.

## 6. Why these typefaces

- **Fraunces 300** — the display line, the plate label, the wordmark. A
  high-contrast serif with a slightly wonky warmth; at 300 weight and 29–46px it
  is a magazine masthead. It is used in three places and nowhere else, so it
  reads as a voice rather than a default.
- **Gabarito 500/600/700** — control labels, buttons, micro-labels. A warm
  geometric that holds up at 9.5px with wide tracking, which is where most
  geometrics fall apart.
- **Onest 400/500** — running text. Low contrast, generous x-height, comfortable
  at 13–15px on a phone. Its job is to disappear.
- **Familjen Grotesk 400/500** — numerals only, with `tabular-nums` so the
  readout does not jitter as it updates. This is the one place where a technical
  face is right: the numbers are measurements.

Four faces sounds like a lot; the load is 160 KB of woff2, self-hosted and
subset, and each face appears in a small, fixed set of roles. Nothing is fetched
from a font CDN, which the Content-Security-Policy would block anyway.

## 7. Why the page is shaped this way

The first version of this page failed on a phone: a giant display word in the
top-left ran under the iOS status bar, four boxed control rows read as a
dashboard, and the readout wrapped mid-phrase across three lines.

The rebuild starts from the constraint rather than the composition:

- **It has to work at 320px wide with a notch.** The masthead is 13px, sits
  below `env(safe-area-inset-top)`, and the tallest thing on screen is the
  artwork once there is one.
- **Settings are words on hairlines.** Four rows of 40–46px: a small uppercase
  label, then the options as neutral pills that fill in when chosen. Targets are 34px and each
  group is one tab stop, with arrow keys and Home/End moving inside it — seven
  counts should not cost seven presses of Tab. At 900px the four rows become a
  two-column grid, which is a layout change rather than a re-skin.
- **The readout is two facts and one optional sentence.** `1080 × 1440 px ·
  ~2.4 MB PNG` fits on one line at 320px (measured with the real font metrics,
  not estimated). The note line only exists when there is something honest to
  disclose — an upscale or the 8192px cap.
- **The action row is a toolbar, not a footer.** It sits outside `#work` and
  sticks to the bottom edge below 900px, with `env(safe-area-inset-bottom)`
  padding, so the primary action is always under a thumb — even on a 568px-tall
  viewport where the column cannot fit in one screen. A sticky element that is
  the last child of a section is clamped by that section, which is why it had to
  move out of `#work` to behave.
- **Short viewports get their own rules.** Below 620px tall the subtitle retires,
  the rows tighten, and the artwork shrinks, because a phone in landscape is
  still a phone.

## 8. What was rejected, and why

- **A giant display word.** Collides with the status bar, reads as shouting, and
  makes the page about the typeface instead of the image.
- **Boxed segmented controls with a solid-black selection.** Turns the settings
  into the loudest element on the page.
- **A specification table.** It restated numbers the readout already gives.
- **A warm clay accent on warm paper.** Pleasant on its own, but it put a colour
  cast on every photo and looked muddy at label sizes.
- **Cool porcelain and slate.** Clean, and the wrong temperature: it reads as a
  product UI, not a designed page. Warm paper with one deep terracotta instead.
- **Tabs for "Seam check" and "Slides".** One view is enough; the reel is the
  check.
- **A sidebar repeating the controls.** Two places to change one setting is a
  bug, not a feature.
- **JSZip, React, Vite, TypeScript.** The whole tool is three files and a canvas.
  A dependency would be a liability here, not a convenience.

## 9. How it was verified

No headless browser was available in the build sandbox (the shipped Chromium
could not load a modern NSS), so verification was done three ways:

1. **jsdom**, against the real markup and the real scripts, with `fetch`,
   `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `localStorage` and
   `document.cookie` instrumented — 61 UI assertions, 0 runtime errors.
2. **A raster harness** (`@jsquash/png`) that decodes the exported bytes and
   measures the seam: adjacent slides agree to 0.00e+0 px at every tier.
3. **Real font metrics** via `opentype.js` on the shipped woff2 files, to check
   that every line of text fits its column at 320px rather than assuming it.
   This is how the seven-count row was sized to give 32px targets at 320px, and
   how the serif display line was checked to break at the right place rather
   than wrap somewhere awkward.

The privacy claim is tested the same way, not asserted in prose: zero attempted
network calls during load, re-crop, ratio change and export; every object URL a
local `blob:`; no cookie, no storage, no service worker.
