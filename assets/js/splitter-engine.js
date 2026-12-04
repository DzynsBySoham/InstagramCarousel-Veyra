/*
  Carousel splitter — slicing engine.
  Plain ES2020. No framework, no build step, no dependencies.

  Two ideas drive everything here:

  1. FRAMING is decided once. Every slide is a crop of one shared rectangle in
     source pixels, so neighbouring edges land on the same coordinate and the
     picture continues across the swipe without a seam. The rectangle is always
     the largest one of the right proportion that fits inside the image, centred.

  2. RESOLUTION is a separate choice on top of that framing. The same rectangle
     can be rendered at 1080, at the 4K tier, at the 8K tier, or at "max" —
     which is every pixel the source can actually supply, with no upscaling.
     Changing resolution never changes what is in the slides, only how big they are.
*/

export const MIN_SLIDES = 2;
export const MAX_SLIDES = 10;

/**
 * Canvas dimensions are not unbounded: browsers cap a single canvas at 16384 px
 * on a side, and a very large one can fail to encode on mobile. 8192 is a safe
 * ceiling that still covers every tier below, so "max" stops there rather than
 * handing someone a file their browser cannot produce.
 */
export const MAX_EDGE = 8192;

/** The three carousel proportions, as width:height. */
export const RATIOS = {
  square: { id: 'square', label: '1:1', w: 1, h: 1, note: 'square' },
  threeFour: { id: 'threeFour', label: '3:4', w: 3, h: 4, note: 'tall' },
  fourFive: { id: 'fourFive', label: '4:5', w: 4, h: 5, note: 'portrait' },
};

export const RATIO_ORDER = ['square', 'threeFour', 'fourFive'];

/**
 * Export sizes per tier, per ratio. These are the published social scale tiers:
 * the 1080 family, the 4K family, and the 8K family. The 4:5 column follows the
 * same ×1.5 step as the others (2304 × 2880 → 3456 × 4320), because a 4:5 slide
 * is narrower than a 3:4 one at the same tier.
 */
export const TIERS = {
  max: { id: 'max', label: 'Max', sizes: null },
  hd: {
    id: 'hd',
    label: '1080',
    sizes: {
      square: [1080, 1080],
      threeFour: [1080, 1440],
      fourFive: [1080, 1350],
    },
  },
  uhd: {
    id: 'uhd',
    label: '4K',
    sizes: {
      square: [3072, 3072],
      threeFour: [3072, 4096],
      fourFive: [2304, 2880],
    },
  },
  k8: {
    id: 'k8',
    label: '8K',
    sizes: {
      square: [4608, 4608],
      threeFour: [4608, 6144],
      fourFive: [3456, 4320],
    },
  },
};

export const TIER_ORDER = ['max', 'hd', 'uhd', 'k8'];

/**
 * The largest centred rectangle of the given panorama aspect that fits in the
 * image, in source pixels. This is the framing, and it does not depend on the
 * export resolution.
 */
function framingRect(imgW, imgH, slides, ratioId) {
  const r = RATIOS[ratioId];
  // panorama is `slides` slides wide and one slide tall
  const aspect = (r.w / r.h) * slides; // width / height

  let srcH = imgH;
  let srcW = srcH * aspect;
  if (srcW > imgW) {
    srcW = imgW;
    srcH = imgW / aspect;
  }

  return {
    srcX: (imgW - srcW) / 2,
    srcY: (imgH - srcH) / 2,
    srcW,
    srcH,
    coverage: (srcW * srcH) / (imgW * imgH),
  };
}

/**
 * How many source pixels one slide can supply with this framing — the hard
 * ceiling on sharpness for a given count and ratio.
 */
export function availablePerSlide(imgW, imgH, slides, ratioId) {
  return framingRect(imgW, imgH, slides, ratioId).srcW / slides;
}

/** Does the source have enough pixels for this tier without upscaling? */
export function tierFits(imgW, imgH, slides, ratioId, tierId) {
  if (tierId === 'max') return true;
  const [w, h] = TIERS[tierId].sizes[ratioId];
  const avail = availablePerSlide(imgW, imgH, slides, ratioId);
  return avail + 0.5 >= w && Math.min(imgW, imgH) > 0 && h > 0;
}

/** The biggest tier this source can fill, for auto-selecting on load. */
export function largestFittingTier(imgW, imgH, slides, ratioId) {
  for (const id of ['k8', 'uhd', 'hd']) {
    if (tierFits(imgW, imgH, slides, ratioId, id)) return id;
  }
  return 'max'; // a source smaller than 1080 per slide: take whatever it has
}

/**
 * Everything needed to render and to describe the export.
 *
 * @param {number} imgW source width
 * @param {number} imgH source height
 * @param {number} slides 2–10
 * @param {'square'|'threeFour'|'fourFive'} ratioId
 * @param {'max'|'hd'|'uhd'|'k8'} tierId
 */
export function computeGeometry(imgW, imgH, slides, ratioId, tierId = 'max') {
  const r = RATIOS[ratioId];
  const frame = framingRect(imgW, imgH, slides, ratioId);
  const avail = frame.srcW / slides;

  let slideW;
  let slideH;
  let capped = false;
  let upscaled = false;

  if (tierId === 'max') {
    // every pixel the source can give, snapped to whole pixels, never upscaled
    slideW = Math.max(1, Math.floor(avail));
    slideH = Math.max(1, Math.round((slideW * r.h) / r.w));

    const longEdge = Math.max(slideW, slideH);
    if (longEdge > MAX_EDGE) {
      const k = MAX_EDGE / longEdge;
      slideW = Math.max(1, Math.floor(slideW * k));
      slideH = Math.max(1, Math.round((slideW * r.h) / r.w));
      capped = true;
    }
  } else {
    [slideW, slideH] = TIERS[tierId].sizes[ratioId];
    // a tier wider than the source is possible but soft, so we say so rather
    // than silently pretending the detail is there
    upscaled = slideW > avail + 0.5;
  }

  return {
    // framing
    srcX: frame.srcX,
    srcY: frame.srcY,
    srcW: frame.srcW,
    srcH: frame.srcH,
    coverage: frame.coverage,
    // export
    slideW,
    slideH,
    panW: slideW * slides,
    panH: slideH,
    // diagnostics
    availPerSlide: avail,
    tier: tierId,
    ratio: ratioId,
    capped,
    upscaled,
    megapixels: (slideW * slideH) / 1e6,
    scale: avail / slideW, // source pixels per output pixel; >1 means downscaled
  };
}

/** Source rectangle for one slide, in source pixels. */
export function slideRect(g, slides, index) {
  const w = g.srcW / slides;
  return { x: g.srcX + w * index, y: g.srcY, w, h: g.srcH };
}

/**
 * Paint one slide onto a canvas at its export size.
 * Previews pass a smaller height and everything scales down proportionally.
 */
export function renderSlide(canvas, img, g, slides, index, previewHeight) {
  const k = previewHeight ? Math.min(1, previewHeight / g.slideH) : 1;
  const w = Math.max(1, Math.round(g.slideW * k));
  const h = Math.max(1, Math.round(g.slideH * k));

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('canvas-2d-unavailable');

  const rect = slideRect(g, slides, index);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, w, h);
}

/** Render one slide at full export size and encode it. */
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

/** `photo-03of10.png` — zero padded so file managers sort the carousel. */
export function slideFileName(base, index, total, format) {
  const pad = Math.max(2, String(total).length);
  const n = String(index + 1).padStart(pad, '0');
  const t = String(total).padStart(pad, '0');
  return `${safeBaseName(base)}-${n}of${t}.${format === 'jpg' ? 'jpg' : 'png'}`;
}

/** Filesystem-safe base name. */
export function safeBaseName(name) {
  const bare = String(name || '')
    .replace(/\.[^./\\]+$/, '')
    .trim();
  const clean = bare
    .replace(/[^\w\-. ]+/g, '-')
    .replace(/[\s_-]*-[\s_-]*/g, '-')
    .replace(/\s+/g, '-');
  const trimmed = clean.replace(/^-+|-+$/g, '');
  // a name made only of dots or dashes is a hidden or unusable file on most systems
  return /[\w]/.test(trimmed) ? trimmed : 'carousel';
}
