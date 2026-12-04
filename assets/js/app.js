/*
  Carousel splitter.
  Plain ES2020 modules, no framework, no build step, no dependencies.

  Flow
    drop ──▶ decode once ──▶ build a reel of slides ──▶ swipe ──▶ download

  The whole app is one state object and three render functions. Re-cropping does
  not re-decode the image and does not touch the DOM structure unless the slide
  count actually changed; only the canvases are repainted.
*/

import {
  computeGeometry,
  largestFittingTier,
  RATIOS,
  renderSlide,
  safeBaseName,
  slideFileName,
  slideToBlob,
  tierFits,
  TIERS,
} from './splitter-engine.js';
import { blobToBytes, createZip } from './zip-writer.js';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 30 * 1024 * 1024;
const PREVIEW_PX = 900; // longest edge of a preview canvas: sharp on a 2x phone
const REPORT_DEBOUNCE = 90; // ms, for the swipe index in the caption

const $ = (id) => document.getElementById(id);

const el = {
  empty: $('empty'),
  work: $('work'),
  act: $('act'),
  plate: $('plate'),
  fileInput: $('file-input'),
  status: $('status'),
  counts: [...document.querySelectorAll('[data-count]')],
  ratios: [...document.querySelectorAll('[data-ratio]')],
  tiers: [...document.querySelectorAll('[data-tier]')],
  formats: [...document.querySelectorAll('[data-format]')],
  reel: $('reel'),
  dimLabel: $('dim-label'),
  zip: $('download-zip'),
  zipLabel: $('zip-label'),
  one: $('download-one'),
  oneLabel: $('one-label'),
  change: $('change'),
  error: $('error'),
  errorEmpty: $('error-empty'),
  // the readout under the settings, updated on every change
  outDims: $('out-dims'),
  outSize: $('out-size'),
  outNote: $('out-note'),
};

const state = {
  file: null,
  img: null,
  slides: 3,
  ratio: 'fourFive',
  tier: 'max',
  format: 'png',
  active: 0,
  busy: false,
  geo: null,
  /** per-slide canvases, kept so a re-cut only repaints rather than rebuilds */
  canvases: [],
};

/* ── small helpers ───────────────────────────────────────────────── */

const announce = (message) => {
  el.status.textContent = message;
};

const readableBytes = (n) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

function showError(message) {
  // a rejection before an image is loaded has nowhere else to live
  const target = state.img ? el.error : el.errorEmpty;
  const other = state.img ? el.errorEmpty : el.error;
  other.hidden = true;
  other.textContent = '';
  target.textContent = message;
  target.hidden = !message;
  if (message) announce(message);
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Wrap a state change in a View Transition when the browser supports it. The
 * update must run even if the transition API throws, or the page would be left
 * showing the old state.
 */
function withTransition(update) {
  const reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    update();
    return;
  }
  let ran = false;
  const once = () => {
    if (ran) return;
    ran = true;
    update();
  };
  try {
    document.startViewTransition(once);
  } catch {
    once();
  }
}

/* ── geometry + painting ─────────────────────────────────────────── */

function recompute() {
  if (!state.img) return;
  const { naturalWidth: w, naturalHeight: h } = state.img;
  state.geo = computeGeometry(w, h, state.slides, state.ratio, state.tier);
  state.active = Math.min(state.active, state.slides - 1);
}

/**
 * Build the reel once per slide count. Each slide is a button containing a
 * canvas, sized from the ratio so the row has no layout jump while painting.
 */
function buildReel() {
  el.reel.replaceChildren();
  state.canvases = [];

  const unit = RATIOS[state.ratio];
  const aspect = unit.h / unit.w;

  for (let i = 0; i < state.slides; i += 1) {
    const item = document.createElement('li');

    const slide = document.createElement('button');
    slide.type = 'button';
    slide.className = 'slide';
    slide.dataset.index = String(i);
    slide.setAttribute('aria-label', `Slide ${i + 1} of ${state.slides}`);
    slide.setAttribute('aria-pressed', String(i === state.active));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(PREVIEW_PX);
    canvas.height = Math.round(PREVIEW_PX * aspect);
    canvas.setAttribute('aria-hidden', 'true');
    slide.style.aspectRatio = `${unit.w} / ${unit.h}`;

    const no = document.createElement('span');
    no.className = 'slide__no';
    no.textContent = String(i + 1);

    slide.append(canvas, no);
    slide.addEventListener('click', () => {
      setActive(i, { scroll: true, announceSlide: true });
    });

    state.canvases.push(canvas);
    item.append(slide);
    el.reel.append(item);
  }
}

/** Repaint every slide at preview resolution. Cheap enough to run on each tweak. */
function paintAll() {
  if (!state.img || !state.geo) return;
  state.canvases.forEach((canvas, i) => {
    renderSlide(canvas, state.img, state.geo, state.slides, i, Math.max(canvas.width, canvas.height));
  });
}

function paintOne(index) {
  const canvas = state.canvases[index];
  if (!canvas || !state.img || !state.geo) return;
  renderSlide(canvas, state.img, state.geo, state.slides, index, Math.max(canvas.width, canvas.height));
}

/* ── active slide ────────────────────────────────────────────────── */

let reportTimer = 0;

function setActive(index, { scroll = false, announceSlide = false, force = false } = {}) {
  const next = Math.max(0, Math.min(state.slides - 1, index));
  // `force` exists because a fresh reel has no active slide yet, and
  // setActive(0) on load would otherwise early-return without marking anything
  if (next === state.active && !scroll && !force) return;
  state.active = next;

  [...el.reel.querySelectorAll('.slide')].forEach((slide, i) => {
    const on = i === next;
    slide.dataset.active = String(on);
    slide.setAttribute('aria-pressed', String(on));
  });

  el.oneLabel.textContent = String(next + 1);

  if (scroll) {
    const slide = el.reel.querySelector(`.slide[data-index="${next}"]`);
    slide?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  if (announceSlide) announce(`Slide ${next + 1} of ${state.slides}`);
}

/** Which slide is closest to the middle of the reel right now. */
function nearestSlide() {
  const slides = [...el.reel.querySelectorAll('.slide')];
  if (!slides.length) return 0;
  const mid = el.reel.scrollLeft + el.reel.clientWidth / 2;
  let best = 0;
  let bestDistance = Infinity;
  slides.forEach((slide, i) => {
    const centre = slide.offsetLeft + slide.offsetWidth / 2;
    const distance = Math.abs(centre - mid);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  });
  return best;
}

el.reel.addEventListener(
  'scroll',
  () => {
    window.clearTimeout(reportTimer);
    reportTimer = window.setTimeout(() => {
      const nearest = nearestSlide();
      if (nearest !== state.active) setActive(nearest);
    }, REPORT_DEBOUNCE);
  },
  { passive: true },
);

el.reel.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  // note: `if (!step)` would also swallow ArrowLeft, because -1 is falsy and 0
  // is the only step that should be ignored here
  if (step === undefined) return;
  event.preventDefault();
  setActive(state.active + step, { scroll: true, announceSlide: true });
  el.reel.querySelector(`.slide[data-index="${state.active}"]`)?.focus();
});

/* ── controls ────────────────────────────────────────────────────── */

/**
 * A radio group has one tab stop and arrow keys to move within it. Without
 * this, Tab walks through all seven slide counts before reaching anything else.
 */
function rove(group, activeButton) {
  group.forEach((b) => {
    b.tabIndex = b === activeButton ? 0 : -1;
  });
}

function gridKeys(group, select) {
  group.forEach((b, i) => {
    b.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      const jump = { Home: 'first', End: 'last' }[event.key];
      if (step === undefined && !jump) return;
      event.preventDefault();
      const next =
        jump === 'first'
          ? group[0]
          : jump === 'last'
            ? group[group.length - 1]
            : group[(i + step + group.length) % group.length];
      next.focus();
      select(next);
    });
  });
}

/** Set the primary button's label unless an export is mid-flight. */
function setActionLabel(text) {
  if (state.busy) return;
  el.zipLabel.textContent = text;
}

function syncControls() {
  el.counts.forEach((b) => {
    b.setAttribute('aria-checked', String(Number(b.dataset.count) === state.slides));
  });
  el.ratios.forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.ratio === state.ratio));
  });
  el.formats.forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.format === state.format));
  });

  // a tier the image cannot fill is struck through, never sold as free detail
  el.tiers.forEach((b) => {
    const id = b.dataset.tier;
    const fits =
      !state.img ||
      tierFits(state.img.naturalWidth, state.img.naturalHeight, state.slides, state.ratio, id);
    b.setAttribute('aria-checked', String(id === state.tier));
    if (fits) b.removeAttribute('data-beyond');
    else b.setAttribute('data-beyond', 'true');
    const label = b.textContent.trim();
    if (id === 'max') b.title = 'Every pixel your image can supply';
    else if (fits) b.title = `${label} tier — your image has enough pixels`;
    else b.title = `${label} tier — your image is smaller, so this is upscaled`;
  });

  rove(el.counts, el.counts.find((b) => b.getAttribute('aria-checked') === 'true') || el.counts[0]);
  rove(el.ratios, el.ratios.find((b) => b.getAttribute('aria-checked') === 'true') || el.ratios[0]);
  rove(el.tiers, el.tiers.find((b) => b.getAttribute('aria-checked') === 'true') || el.tiers[0]);
  rove(el.formats, el.formats.find((b) => b.getAttribute('aria-checked') === 'true') || el.formats[0]);

  setActionLabel(`Download ${state.slides} slides`);
  el.oneLabel.textContent = String(state.active + 1);

  const g = state.geo;
  const unit = RATIOS[state.ratio];

  if (!g) {
    el.dimLabel.textContent = '—';
    el.outDims.textContent = '—';
    el.outSize.textContent = '—';
    el.outNote.textContent = '';
    el.outNote.hidden = true;
    return;
  }

  el.dimLabel.textContent = `${g.panW} × ${g.panH}`;
  el.outDims.textContent = `${g.slideW} × ${g.slideH} px`;

  const perSlide = g.megapixels * (state.format === 'png' ? 1.55 : 0.28);
  el.outSize.textContent = `~${readableBytes(perSlide * 1024 * 1024)} ${state.format === 'png' ? 'PNG' : 'JPEG'}`;

  // the note earns its line: warn when detail is invented, otherwise stay quiet
  let note = '';
  if (g.upscaled) {
    note = `Upscaled — your image only supplies ${Math.round(g.availPerSlide)} px per slide.`;
  } else if (g.capped) {
    note = 'Capped at 8192 px so the browser can encode it.';
  }

  el.outNote.hidden = !note;
  el.outNote.textContent = note;
  if (note && g.upscaled) el.outNote.classList.add('readout__warn');
  else el.outNote.classList.remove('readout__warn');
}

function setSlides(count) {
  const next = Math.max(2, Math.min(10, count));
  if (next === state.slides) return;
  state.slides = next;
  recompute();

  // only rebuild the DOM when the number of nodes actually changes
  withTransition(() => {
    buildReel();
    paintAll();
    setActive(0, { force: true });
    syncControls();
  });

  requestAnimationFrame(() => {
    el.reel.querySelector('.slide[data-index="0"]')?.scrollIntoView({
      behavior: 'auto',
      block: 'nearest',
      inline: 'center',
    });
  });

  announce(`${next} slides`);
}

function setRatio(ratio) {
  if (ratio === state.ratio) return;
  state.ratio = ratio;
  recompute();
  buildReel();
  paintAll();
  setActive(0, { force: true });
  syncControls();
  announce(`Ratio ${RATIOS[ratio].w} by ${RATIOS[ratio].h}. Slides recut.`);
}

function setTier(tier) {
  if (tier === state.tier) return;
  state.tier = tier;
  recompute();
  paintAll();
  syncControls();
  const g = state.geo;
  announce(
    tier === 'max'
      ? `Max resolution, ${g.slideW} by ${g.slideH} per slide`
      : `${TIERS[tier].label} tier, ${g.slideW} by ${g.slideH} per slide${g.upscaled ? ', upscaled from your image' : ''}`,
  );
}

function setFormat(format) {
  if (format === state.format) return;
  state.format = format;
  syncControls();
  announce(`${format === 'png' ? 'PNG' : 'JPEG'} selected`);
}

/* ── file intake ─────────────────────────────────────────────────── */

function acceptFile(file) {
  if (!file) return;

  if (!ACCEPTED.includes(file.type)) {
    showError(`${file.name || 'That file'} is not a JPEG, PNG or WebP. Convert it, then drop it again.`);
    return;
  }
  if (file.size > MAX_BYTES) {
    showError('That image is over 30 MB. Export a smaller copy and try again.');
    return;
  }

  announce('Opening image…');
  const url = URL.createObjectURL(file);
  const img = new Image();

  img.onload = () => {
    URL.revokeObjectURL(url);
    showError('');
    el.error.hidden = true;
    state.file = file;
    state.img = img;
    state.active = 0;

    // picking the largest tier the image can genuinely fill means the first
    // thing a user sees is sharp, without them having to reason about pixels
    state.tier = largestFittingTier(img.naturalWidth, img.naturalHeight, state.slides, state.ratio);

    withTransition(() => {
      el.empty.hidden = true;
      el.work.hidden = false;
      el.act.hidden = false;
      recompute();
      buildReel();
      paintAll();
      setActive(0, { force: true });
      syncControls();
    });

    requestAnimationFrame(() => {
      el.reel.querySelector('.slide[data-index="0"]')?.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
        inline: 'center',
      });
      announce(`${state.slides} slides ready`);
    });
  };

  img.onerror = () => {
    URL.revokeObjectURL(url);
    showError('That image could not be decoded. It may be corrupt, or an unusual variant.');
  };

  img.src = url;
}

/* ── downloads ───────────────────────────────────────────────────── */

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function setBusy(busy, label) {
  state.busy = busy;
  el.zip.disabled = busy;
  el.one.disabled = busy;
  el.change.disabled = busy;
  // the settings would re-cut the reel under an in-flight export
  [...el.counts, ...el.ratios, ...el.tiers, ...el.formats].forEach((b) => {
    b.disabled = busy;
  });
  if (busy) el.zip.setAttribute('data-busy', 'true');
  else el.zip.removeAttribute('data-busy');
  if (label) el.zipLabel.textContent = label;
}

async function downloadOne() {
  if (!state.img || state.busy) return;
  setBusy(true, 'Preparing…');
  try {
    const blob = await slideToBlob(state.img, state.geo, state.slides, state.active, state.format);
    saveBlob(blob, slideFileName(safeBaseName(state.file.name), state.active, state.slides, state.format));
    announce(`Slide ${state.active + 1} downloaded`);
    el.zipLabel.textContent = 'Saved';
    window.setTimeout(() => {
      if (!state.busy) setActionLabel(`Download ${state.slides} slides`);
    }, 1600);
  } catch {
    showError('That slide could not be exported. Try a smaller image or JPEG.');
  } finally {
    setBusy(false);
    if (!el.zipLabel.textContent.startsWith('Saved')) syncControls();
  }
}

async function downloadAll() {
  if (!state.img || state.busy) return;
  setBusy(true, `Preparing 1 / ${state.slides}…`);

  const base = safeBaseName(state.file.name);
  try {
    const entries = [];
    for (let i = 0; i < state.slides; i += 1) {
      const blob = await slideToBlob(state.img, state.geo, state.slides, i, state.format);
      entries.push({
        name: slideFileName(base, i, state.slides, state.format),
        data: await blobToBytes(blob),
      });
      el.zipLabel.textContent = `Preparing ${i + 1} / ${state.slides}…`;
      await nextFrame();
    }

    saveBlob(createZip(entries), `${base}-carousel.zip`);
    announce(`${state.slides} slides downloaded as a zip`);

    // go through setBusy so the settings and Change image unlock with it
    setBusy(false);
    el.zipLabel.textContent = 'Saved';
    // hold the confirmation long enough to read, then return to whatever the
    // slide count is *now* — it may have changed while the zip was encoding
    window.setTimeout(() => setActionLabel(`Download ${state.slides} slides`), 1600);
  } catch {
    showError('The zip could not be built. Try downloading slides one at a time.');
    setBusy(false);
    syncControls();
  }
}

/* ── wiring ──────────────────────────────────────────────────────── */

el.counts.forEach((b) => b.addEventListener('click', () => setSlides(Number(b.dataset.count))));
el.ratios.forEach((b) => b.addEventListener('click', () => setRatio(b.dataset.ratio)));
el.tiers.forEach((b) => b.addEventListener('click', () => setTier(b.dataset.tier)));
el.formats.forEach((b) => b.addEventListener('click', () => setFormat(b.dataset.format)));

gridKeys(el.counts, (b) => setSlides(Number(b.dataset.count)));
gridKeys(el.ratios, (b) => setRatio(b.dataset.ratio));
gridKeys(el.tiers, (b) => setTier(b.dataset.tier));
gridKeys(el.formats, (b) => setFormat(b.dataset.format));

el.zip.addEventListener('click', downloadAll);
el.one.addEventListener('click', downloadOne);
el.change.addEventListener('click', () => el.fileInput.click());

el.plate.addEventListener('click', () => el.fileInput.click());
el.plate.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    el.fileInput.click();
  }
});

el.fileInput.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  acceptFile(file);
  // clear so picking the same file again still fires `change`
  if (file) event.target.value = '';
});

['dragenter', 'dragover'].forEach((type) =>
  el.plate.addEventListener(type, (event) => {
    event.preventDefault();
    el.plate.dataset.active = 'true';
  }),
);

el.plate.addEventListener('dragleave', (event) => {
  // dragleave also fires when crossing a child, so only clear on a real exit
  if (!el.plate.contains(event.relatedTarget)) el.plate.dataset.active = 'false';
});

['dragend', 'drop'].forEach((type) =>
  el.plate.addEventListener(type, () => {
    el.plate.dataset.active = 'false';
  }),
);

el.plate.addEventListener('drop', (event) => {
  event.preventDefault();
  el.plate.dataset.active = 'false';
  acceptFile(event.dataTransfer?.files?.[0]);
});

// dropping anywhere else must not navigate the tab away from the tool
['dragover', 'drop'].forEach((type) =>
  window.addEventListener(type, (event) => {
    if (!el.plate.contains(event.target) && el.plate.offsetParent !== null) event.preventDefault();
  }),
);

// paste anywhere on the page
window.addEventListener('paste', (event) => {
  const item = [...(event.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
  const file = item?.getAsFile();
  if (file) acceptFile(file);
});

// width changes move the snap positions, so re-centre the active slide
let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (!state.img) return;
    el.reel.querySelector(`.slide[data-index="${state.active}"]`)?.scrollIntoView({
      behavior: 'auto',
      block: 'nearest',
      inline: 'center',
    });
  }, 140);
});

/* ── boot ────────────────────────────────────────────────────────── */

// "⌘V" on a Mac, "Ctrl V" everywhere else — the glyph is set in markup so it is
// present without JS, then corrected here for the platform actually in use
const pasteKey = document.querySelector('[data-paste-key]');
if (pasteKey && !/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)) {
  pasteKey.textContent = 'Ctrl V';
}

syncControls();
