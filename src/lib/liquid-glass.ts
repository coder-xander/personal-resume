/**
 * Liquid glass — edge refraction and pointer highlight.
 *
 * Each lens element gets its own SVG displacement map, sized to its box, so the
 * backdrop bends along the rim the way it does through a thick slab of glass.
 * Only Chromium renders url() filters inside backdrop-filter; every other engine
 * keeps the plain frosted material defined in glass.css.
 */

interface Lens {
  selector: string;
  /** Width of the curved rim, in px. */
  rim: number;
  /** Furthest distance the backdrop is pulled inwards at the very edge, in px. */
  shift: number;
}

const LENSES: Lens[] = [
  { selector: '.header-inner', rim: 20, shift: 26 },
  { selector: '.atlas-panel', rim: 34, shift: 52 },
  { selector: '.project-spec', rim: 28, shift: 40 },
  { selector: '.pipeline-panel', rim: 28, shift: 40 },
  { selector: '.search-form', rim: 20, shift: 26 },
];

const SHEEN = '.header-inner, .atlas-panel, .panel, .card, .search-form';
const SVG_NS = 'http://www.w3.org/2000/svg';

const svg = (name: string, attributes: Record<string, string | number>) => {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
};

/** Red/green encode x/y displacement; 128 is neutral. */
const drawMap = (width: number, height: number, radius: number, rim: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const { data } = image;
  const halfW = width / 2;
  const halfH = height / 2;
  const r = Math.min(radius, halfW, halfH);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;
      const qx = Math.abs(px) - (halfW - r);
      const qy = Math.abs(py) - (halfH - r);

      // Rounded-rect distance to the edge plus its outward normal.
      let nx = 0;
      let ny = 0;
      let depth: number;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        depth = r - length;
        nx = (qx / length) * Math.sign(px);
        ny = (qy / length) * Math.sign(py);
      } else if (qx > qy) {
        depth = r - qx;
        nx = Math.sign(px);
      } else {
        depth = r - qy;
        ny = Math.sign(py);
      }

      const t = 1 - Math.min(Math.max(depth / rim, 0), 1);
      const bend = 1 - Math.sqrt(1 - t * t);
      const offset = (y * width + x) * 4;
      data[offset] = Math.round(128 - nx * bend * 127);
      data[offset + 1] = Math.round(128 - ny * bend * 127);
      data[offset + 2] = 128;
      data[offset + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
};

const setupLenses = () => {
  const isChromium = /\bChrome\//.test(navigator.userAgent);
  if (!isChromium || !CSS.supports('backdrop-filter', 'url(#lens)')) return;
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return;

  const targets = LENSES.flatMap((lens) =>
    [...document.querySelectorAll<HTMLElement>(lens.selector)].map((element) => ({ element, lens })),
  );
  if (!targets.length) return;

  const host = svg('svg', { 'aria-hidden': 'true', focusable: 'false' });
  host.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  document.body.append(host);

  const updates = new Map<Element, () => void>();

  targets.forEach(({ element, lens }, index) => {
    const id = `liquid-lens-${index}`;
    const filter = svg('filter', {
      id,
      filterUnits: 'userSpaceOnUse',
      primitiveUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB',
      x: 0,
      y: 0,
    });
    const map = svg('feImage', { x: 0, y: 0, result: 'map', preserveAspectRatio: 'none' });
    filter.append(
      map,
      svg('feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'map',
        scale: lens.shift * 2,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
      }),
    );
    host.append(filter);

    let lastSize = '';
    updates.set(element, () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const size = `${width}x${height}`;
      if (!width || !height || size === lastSize) return;
      lastSize = size;

      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const href = drawMap(width, height, radius, Math.min(lens.rim, height / 2));
      if (!href) return;
      for (const node of [filter, map]) {
        node.setAttribute('width', String(width));
        node.setAttribute('height', String(height));
      }
      map.setAttribute('href', href);
      element.style.setProperty('--glass-lens', `url(#${id})`);
    });
  });

  const pending = new Set<Element>();
  const observer = new ResizeObserver((entries) => {
    if (!pending.size) {
      requestAnimationFrame(() => {
        for (const element of pending) updates.get(element)?.();
        pending.clear();
      });
    }
    for (const entry of entries) pending.add(entry.target);
  });
  for (const { element } of targets) observer.observe(element);
};

/** Moves the specular highlight with the pointer; glass.css paints it. */
const setupSheen = () => {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  for (const element of document.querySelectorAll<HTMLElement>(SHEEN)) {
    element.addEventListener(
      'pointermove',
      (event) => {
        const box = element.getBoundingClientRect();
        element.style.setProperty('--sheen-x', `${event.clientX - box.left}px`);
        element.style.setProperty('--sheen-y', `${event.clientY - box.top}px`);
      },
      { passive: true },
    );
  }
};

export const setupLiquidGlass = () => {
  setupLenses();
  setupSheen();
};
