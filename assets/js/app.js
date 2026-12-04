/*
  Veyra — splitter UI controller.
  Plain DOM, one small state object, no framework. Everything the page needs is
  wired here: file intake, live re-slicing, downloads and the FAQ.

  Copyright-free by construction: no dependencies, no build step. Open
  index.html from a disk or serve the folder and it runs.
*/

import {
  computeGeometry,
  MAX_SLIDES,
  MIN_SLIDES,
  RATIOS,
  renderPanorama,
  renderSlide,
  safeBaseName,
  slideFileName,
  slideToBlob,
} from './splitter-engine.js';
import { blobToBytes, createZip } from './zip-writer.js';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 30 * 1024 * 1024;
const PREVIEW_H = 420;
const TILE_H = 74;

const $ = (id) => document.getElementById(id);

const el = {
  statusDot: $('status-dot'),
  statusText: $('status-text'),
  slidesNumber: $('slides-number'),
  slidesDown: $('slides-down'),
  slidesUp: $('slides-up'),
  quickpick: [...document.querySelectorAll('[data-count]')],
  ratios: [...document.querySelectorAll('[data-ratio]')],
  formats: [...document.querySelectorAll('[data-format]')],
  statSlide: $('stat-slide'),
  statPano: $('stat-pano'),
  statCrop: $('stat-crop'),
  statSize: $('stat-size'),
  tabPano: $('tab-pano'),
  tabSlides: $('tab-slides'),
  viewPano: $('view-pano'),
  viewSlides: $('view-slides'),
  progress: $('progress'),
  progressPct: $('progress-pct'),
  progressBar: $('progress-bar'),
  acceptHint: $('accept-hint'),
  downloadOne: $('download-one'),
  downloadOneLabel: $('download-one-label'),
  downloadZip: $('download-zip'),
  downloadZipLabel: $('download-zip-label'),
  drop: $('drop'),
  panoCanvas: $('pano-canvas'),
  panoCuts: $('pano-cuts'),
  slideCanvas: $('slide-canvas'),
  slidePosition: $('slide-position'),
  slideDims: $('slide-dims'),
  prev: $('prev'),
  next: $('next'),
  strip: $('strip'),
  workFoot: $('work-foot'),
  error: $('error'),
  filechip: $('filechip'),
  fileName: $('file-name'),
  fileMeta: $('file-meta'),
  reset: $('reset'),
  fileInput: $('file-input'),
};

const state = {
  file: null,
  img: null,
  slides: 3,
  ratio: 'portrait',
  format: 'png',
  view: 'pano',
  active: 0,
  busy: false,
  geometry: null,
  // which way the pager last moved, so the preview slides in from that side
  direction: 'next',
};

/* ── helpers ──────────────────────────────────────────────────────── */

const readableBytes = (n) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const setStatus = (text, tone = 'idle') => {
  el.statusText.textContent = text;
  el.statusDot.className =
    tone === 'ready' ? 'dot dot--ok' : tone === 'busy' ? 'dot dot--busy' : 'dot';
};

const showError = (message) => {
  el.error.textContent = message;
  el.error.hidden = !message;
};

const setProgress = (fraction, label) => {
  if (fraction === null) {
    el.progress.hidden = true;
    el.progress.classList.remove('progress-live');
    return;
  }
  el.progress.hidden = false;
  el.progress.classList.add('progress-live');
  const pct = Math.round(fraction * 100);
  el.progressBar.style.width = `${pct}%`;
  el.progressPct.textContent = label ?? `${pct}%`;
};

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/* ── rendering ────────────────────────────────────────────────────── */

function updateStats() {
  const g = state.geometry;
  const unit = RATIOS[state.ratio];

  el.statSlide.textContent = `${unit.w} × ${unit.h}`;
  el.statPano.textContent = g ? `${Math.round(g.panW)} × ${Math.round(g.panH)}` : '—';
  el.statCrop.textContent = g ? `${Math.round((1 - g.coverage) * 100)}% trimmed` : '—';

  const megapixels = (unit.w * unit.h) / 1e6;
  const perSlide = megapixels * (state.format === 'png' ? 1.55 : 0.28) * 1024 * 1024;
  el.statSize.textContent = g ? `~${readableBytes(perSlide)} / slide` : '—';

  el.slideDims.textContent = `${unit.w} × ${unit.h} ${state.format === 'png' ? 'PNG' : 'JPEG'}`;
  el.downloadOneLabel.textContent = `Slide ${state.active + 1}`;
  el.downloadZipLabel.textContent = `Download all ${state.slides}`;
}

function updateControls() {
  el.slidesNumber.textContent = String(state.slides);
  el.slidesDown.disabled = state.slides <= MIN_SLIDES;
  el.slidesUp.disabled = state.slides >= MAX_SLIDES;

  el.quickpick.forEach((b) => {
    b.setAttribute('aria-pressed', String(Number(b.dataset.count) === state.slides));
  });
  el.ratios.forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.ratio === state.ratio));
  });
  el.formats.forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.format === state.format));
  });

  const ready = Boolean(state.img);
  el.tabSlides.disabled = !ready;
  el.downloadOne.hidden = !ready;
  el.downloadZip.hidden = !ready;
  el.acceptHint.hidden = ready;
  el.workFoot.hidden = !ready && !state.file;
}

function buildCuts() {
  el.panoCuts.replaceChildren();
  for (let i = 0; i < state.slides; i += 1) {
    const cut = document.createElement('div');
    cut.className = 'panorama__cut';
    cut.style.width = `${100 / state.slides}%`;
    const label = document.createElement('span');
    label.className = 'num';
    label.textContent = String(i + 1);
    cut.append(label);
    el.panoCuts.append(cut);
  }
}

function buildStrip() {
  el.strip.replaceChildren();
  const aspect = RATIOS[state.ratio].h / RATIOS[state.ratio].w;
  const width = 54;
  for (let i = 0; i < state.slides; i += 1) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.style.width = `${width}px`;
    tile.style.height = `${Math.round(width * aspect)}px`;
    tile.setAttribute('aria-pressed', String(i === state.active));
    tile.setAttribute('aria-label', `Show slide ${i + 1}`);

    const canvas = document.createElement('canvas');
    canvas.dataset.index = String(i);
    tile.append(canvas);

    const no = document.createElement('span');
    no.className = 'tile__no';
    no.textContent = String(i + 1);
    tile.append(no);

    tile.addEventListener('click', () => {
      state.direction = i > state.active ? 'next' : 'prev';
      state.active = i;
      syncActive();
    });

    el.strip.append(tile);
  }
}

function syncActive() {
  el.slidePosition.textContent = `${state.active + 1}/${state.slides}`;
  el.prev.disabled = state.active === 0;
  el.next.disabled = state.active === state.slides - 1;
  el.downloadOneLabel.textContent = `Slide ${state.active + 1}`;
  [...el.strip.children].forEach((tile, i) => {
    tile.setAttribute('aria-pressed', String(i === state.active));
  });
  paintSlide();

  // Replay the entrance animation on the preview canvas only, so moving through
  // slides feels like a swipe rather than a hard swap.
  const canvas = el.slideCanvas;
  canvas.classList.remove('slide-canvas--next', 'slide-canvas--prev');
  void canvas.offsetWidth; // force a reflow so the animation restarts
  canvas.classList.add(`slide-canvas--${state.direction}`);

  el.slideCanvas.setAttribute('aria-label', `Slide ${state.active + 1} of ${state.slides}`);
}

function paintPanorama() {
  if (!state.img) return;
  renderPanorama(el.panoCanvas, state.img, state.geometry);
}

function paintSlide() {
  if (!state.img) return;
  if (state.view === 'slides') {
    renderSlide(el.slideCanvas, state.img, state.geometry, state.slides, state.active, PREVIEW_H);
    [...el.strip.querySelectorAll('canvas')].forEach((canvas) => {
      const i = Number(canvas.dataset.index);
      renderSlide(canvas, state.img, state.geometry, state.slides, i, TILE_H);
    });
  }
}

function recompute() {
  if (!state.img) {
    updateStats();
    updateControls();
    return;
  }
  state.geometry = computeGeometry(
    state.img.naturalWidth,
    state.img.naturalHeight,
    state.slides,
    state.ratio,
  );
  state.active = Math.min(state.active, state.slides - 1);

  buildCuts();
  buildStrip();
  syncActive();
  updateStats();
  updateControls();
  paintPanorama();
  paintSlide();

  if (state.view === 'pano') {
    showView('pano');
  }
}

function showView(view) {
  state.view = view;
  const pano = view === 'pano';
  el.viewPano.hidden = !pano;
  el.viewSlides.hidden = pano;
  el.tabPano.setAttribute('aria-selected', String(pano));
  el.tabSlides.setAttribute('aria-selected', String(!pano));
  if (pano) paintPanorama();
  else paintSlide();
}

/* ── file intake ──────────────────────────────────────────────────── */

function acceptFile(file) {
  if (!file) return;

  if (!ACCEPTED.includes(file.type)) {
    showError(
      `${file.name || 'That file'} is not a JPEG, PNG or WebP image. Convert it first, then drop it again.`,
    );
    return;
  }
  if (file.size > MAX_BYTES) {
    showError('That image is over 30 MB. Export a smaller copy of the wide image and try again.');
    return;
  }

  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    showError('');
    state.file = file;
    state.img = img;
    state.active = 0;

    el.fileName.textContent = file.name;
    el.fileMeta.textContent = readableBytes(file.size);
    el.workFoot.hidden = false;
    el.tabSlides.disabled = false;

    setStatus(`${img.naturalWidth} × ${img.naturalHeight} px loaded`, 'ready');
    el.drop.hidden = true;
    recompute();
    showView('pano');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    showError('That image could not be decoded. It may be corrupt or an unusual variant.');
  };
  img.src = url;
}

function resetFile() {
  state.file = null;
  state.img = null;
  state.geometry = null;
  state.active = 0;
  state.busy = false;
  el.fileInput.value = '';
  el.workFoot.hidden = true;
  el.tabSlides.disabled = true;
  showError('');
  setProgress(null);
  setStatus('Waiting for an image');
  updateStats();
  updateControls();
  showView('pano');
  el.drop.hidden = false;
  el.viewPano.hidden = true;
  el.tabPano.setAttribute('aria-selected', 'true');
  el.tabSlides.setAttribute('aria-selected', 'false');
  el.panoCuts.replaceChildren();
  el.strip.replaceChildren();
}

/* ── downloads ────────────────────────────────────────────────────── */

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function downloadCurrent() {
  // Re-entry guard: a second click mid-encode would race the first download.
  if (!state.img || state.busy) return;
  state.busy = true;
  setStatus('Exporting slide', 'busy');
  setProgress(0.4, 'Encoding');
  try {
    const blob = await slideToBlob(
      state.img,
      state.geometry,
      state.slides,
      state.active,
      state.format,
    );
    const base = safeBaseName(state.file.name);
    saveBlob(blob, slideFileName(base, state.active, state.slides, state.format));
    setStatus('Slide exported', 'ready');
  } catch (err) {
    showError('Slide export failed. Try a smaller source image or a different format.');
    setStatus('Export failed');
  } finally {
    state.busy = false;
    setProgress(null);
  }
}

async function downloadAll() {
  if (!state.img || state.busy) return;
  state.busy = true;
  showError('');
  const base = safeBaseName(state.file.name);
  el.downloadZip.setAttribute('aria-disabled', 'true');
  setStatus(`Building ZIP · 0/${state.slides}`, 'busy');
  setProgress(0);

  try {
    const entries = [];
    for (let i = 0; i < state.slides; i += 1) {
      const blob = await slideToBlob(state.img, state.geometry, state.slides, i, state.format);
      entries.push({
        name: slideFileName(base, i, state.slides, state.format),
        data: await blobToBytes(blob),
      });
      setProgress((i + 1) / state.slides, `Slide ${i + 1}/${state.slides}`);
      setStatus(`Building ZIP · ${i + 1}/${state.slides}`, 'busy');
      await nextFrame();
    }

    const zip = createZip(entries);
    saveBlob(zip, `${base}-carousel.zip`);
    setStatus(`${state.slides} slides zipped`, 'ready');
  } catch (err) {
    showError('The ZIP could not be built. Try exporting slides one at a time.');
    setStatus('Export failed');
  } finally {
    state.busy = false;
    el.downloadZip.removeAttribute('aria-disabled');
    setProgress(null);
  }
}

/* ── wiring ───────────────────────────────────────────────────────── */

function setSlides(n) {
  const next = Math.min(MAX_SLIDES, Math.max(MIN_SLIDES, n));
  if (next === state.slides) return;
  state.slides = next;
  recompute();
}

el.slidesDown.addEventListener('click', () => setSlides(state.slides - 1));
el.slidesUp.addEventListener('click', () => setSlides(state.slides + 1));
el.quickpick.forEach((b) =>
  b.addEventListener('click', () => setSlides(Number(b.dataset.count))),
);

el.ratios.forEach((b) =>
  b.addEventListener('click', () => {
    if (state.ratio === b.dataset.ratio) return;
    state.ratio = b.dataset.ratio;
    recompute();
  }),
);

el.formats.forEach((b) =>
  b.addEventListener('click', () => {
    state.format = b.dataset.format;
    updateStats();
    updateControls();
  }),
);

el.tabPano.addEventListener('click', () => showView('pano'));
el.tabSlides.addEventListener('click', () => {
  if (!el.tabSlides.disabled) showView('slides');
});

el.prev.addEventListener('click', () => {
  state.direction = 'prev';
  state.active = Math.max(0, state.active - 1);
  syncActive();
});
el.next.addEventListener('click', () => {
  state.direction = 'next';
  state.active = Math.min(state.slides - 1, state.active + 1);
  syncActive();
});

el.downloadOne.addEventListener('click', downloadCurrent);
el.downloadZip.addEventListener('click', downloadAll);
el.reset.addEventListener('click', resetFile);

/* drop zone */
el.drop.addEventListener('click', () => el.fileInput.click());
el.drop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    el.fileInput.click();
  }
});
el.fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  acceptFile(file);
  // Clear the input so re-picking the same file fires `change` again.
  if (file) e.target.value = '';
});

['dragenter', 'dragover'].forEach((type) =>
  el.drop.addEventListener(type, (e) => {
    e.preventDefault();
    el.drop.dataset.active = 'true';
  }),
);
el.drop.addEventListener('dragleave', (e) => {
  // dragleave also fires when the pointer crosses a child, so only clear the
  // highlight when it has actually left the dropzone box.
  if (!el.drop.contains(e.relatedTarget)) el.drop.dataset.active = 'false';
});
['dragend', 'drop'].forEach((type) =>
  el.drop.addEventListener(type, () => {
    el.drop.dataset.active = 'false';
  }),
);
el.drop.addEventListener('drop', (e) => {
  e.preventDefault();
  acceptFile(e.dataTransfer?.files?.[0]);
});
// dropping anywhere else in the page should not navigate away from the tool
['dragover', 'drop'].forEach((type) =>
  window.addEventListener(type, (e) => {
    if (!el.drop.contains(e.target)) e.preventDefault();
  }),
);

/* pasting an image anywhere on the page */
window.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
  const file = item?.getAsFile();
  if (file) acceptFile(file);
});

/* keyboard paging while the slides view is open */
window.addEventListener('keydown', (e) => {
  if (state.view !== 'slides' || !state.img) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'ArrowRight') el.next.click();
  if (e.key === 'ArrowLeft') el.prev.click();
});

/* ── FAQ ──────────────────────────────────────────────────────────── */

document.querySelectorAll('.faq__q').forEach((button) => {
  button.addEventListener('click', () => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    panel.dataset.open = String(!open);
    const sign = button.querySelector('.faq__sign');
    if (sign) sign.textContent = open ? '+' : '−';
  });
});

/* One-shot reveal for the privacy boundary. An IntersectionObserver is cheaper
   than a scroll handler and runs once; if the browser lacks it the line is
   simply visible from the start, which is the correct fallback. */
const guardFigure = document.getElementById('guard-figure');
if (guardFigure && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          guardFigure.dataset.seen = 'true';
          observer.disconnect();
        }
      });
    },
    { threshold: 0.4 },
  );
  observer.observe(guardFigure);
} else if (guardFigure) {
  guardFigure.dataset.seen = 'true';
}

/* ── boot ─────────────────────────────────────────────────────────── */

updateStats();
updateControls();
setStatus('Waiting for an image');
