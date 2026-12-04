/*
  Veyra — carousel splitter engine.
  Plain ES2020. No framework, no build step, no external libraries.

  The whole split is described by one rectangle in source pixels: every slide is a
  crop of that same rectangle at the same scale, so neighbouring edges land on the
  exact same coordinate and the picture continues without a seam.
*/

export const MIN_SLIDES = 2;
export const MAX_SLIDES = 10;

export const RATIOS = {
  portrait: {
    name: 'Portrait 4:5',
    meta: '1080 × 1350 · maximum feed height',
    w: 1080,
    h: 1350,
  },
  square: {
    name: 'Square 1:1',
    meta: '1080 × 1080 · classic grid',
    w: 1080,
    h: 1080,
  },
};

/**
 * Work out the shared panorama rectangle for a source image.
 *
 * The panorama is (slideWidth × slides) × slideHeight at export size. We keep a
 * single scale for both axes, which preserves the source aspect inside the crop
 * and means no slide is ever stretched.
 *
 * @param {number} imgW  source width in pixels
 * @param {number} imgH  source height in pixels
 * @param {number} slides 2–10
 * @param {'portrait'|'square'} ratio
 */
export function computeGeometry(imgW, imgH, slides, ratio) {
  const unit = RATIOS[ratio];
  const panW = unit.w * slides;
  const panH = unit.h;

  // `cover`: the crop must be able to fill the panorama on both axes.
  const scale = Math.max(panW / imgW, panH / imgH);
  const srcW = panW / scale;
  const srcH = panH / scale;

  return {
    panW,
    panH,
    slideW: unit.w,
    slideH: unit.h,
    srcX: (imgW - srcW) / 2,
    srcY: (imgH - srcH) / 2,
    srcW,
    srcH,
    scale,
    trimX: Math.max(0, (imgW - srcW) / 2),
    trimY: Math.max(0, (imgH - srcH) / 2),
    // 1 means the source is used edge to edge; lower means we cropped.
    coverage: (srcW * srcH) / (imgW * imgH),
    upscaled: scale > 1.005,
  };
}

/** Source rectangle for one slide, in source pixels. */
export function slideRect(g, slides, index) {
  const w = g.srcW / slides;
  return { x: g.srcX + w * index, y: g.srcY, w, h: g.srcH };
}

/**
 * Paint one slide onto a canvas. `maxHeight` shrinks the raster for previews;
 * leave it out to render at the true export size.
 */
export function renderSlide(canvas, img, g, slides, index, maxHeight) {
  const k = maxHeight ? Math.min(1, maxHeight / g.slideH) : 1;
  const w = Math.max(1, Math.round(g.slideW * k));
  const h = Math.max(1, Math.round(g.slideH * k));

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas-2d-unavailable');

  const r = slideRect(g, slides, index);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, w, h);
}

/** Paint the whole panorama — used for the seam-check preview. */
export function renderPanorama(canvas, img, g, maxWidth = 2600) {
  const k = Math.min(1, maxWidth / g.panW);
  const w = Math.round(g.panW * k);
  const h = Math.round(g.panH * k);

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas-2d-unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, g.srcX, g.srcY, g.srcW, g.srcH, 0, 0, w, h);
}

/** Render one slide at full export resolution and encode it. */
export function slideToBlob(img, g, slides, index, format) {
  const canvas = document.createElement('canvas');
  renderSlide(canvas, img, g, slides, index);
  const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.92 : undefined;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (blob) resolve(blob);
        else reject(new Error('encode-failed'));
      },
      type,
      quality,
    );
  });
}

/** `beach-03of10.png` — zero padded so file managers sort the carousel. */
export function slideFileName(base, index, total, format) {
  const pad = Math.max(2, String(total).length);
  const n = String(index + 1).padStart(pad, '0');
  const t = String(total).padStart(pad, '0');
  return `${safeBaseName(base)}-${n}of${t}.${format === 'jpg' ? 'jpg' : 'png'}`;
}

/**
 * Filesystem-safe base name: strips the extension, collapses whitespace and
 * punctuation runs into single dashes, and trims dashes from both ends.
 */
export function safeBaseName(name) {
  const bare = String(name || '')
    .replace(/\.[^.\/\\]+$/, '')
    .trim();
  const clean = bare
    .replace(/[^\w\-. ]+/g, '-')
    .replace(/[\s_-]*-[\s_-]*/g, '-')
    .replace(/\s+/g, '-');
  const trimmed = clean.replace(/^-+|-+$/g, '');
  // A name made only of dots or dashes is a hidden or unusable file on most systems.
  return /[\w]/.test(trimmed) ? trimmed : 'carousel';
}
