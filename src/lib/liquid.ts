/**
 * Viscous liquid — everything on the site that stretches, sticks and merges.
 *
 * 1. mountPool: a WebGL surface of merging drops (hero and contact panel).
 * 2. stickyIndicator: the selected pill drags a tail to its next position.
 * 3. stickyButton: the pointer pulls a lobe out of a primary button.
 * 4. risingFill / flowingBead: CSS-animated drops under the #goo filter.
 *
 * With prefers-reduced-motion the pools draw one still frame and the rest
 * stays off. Loops stop when nothing moves or the canvas is off screen.
 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- shared spring loop -------------------------------------------- */

class Spring {
  value: number;
  target: number;
  velocity = 0;

  constructor(value: number, private stiffness: number, private damping: number) {
    this.value = value;
    this.target = value;
  }

  jump(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  /** Returns true while still moving. */
  step(dt: number) {
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
    if (Math.abs(this.velocity) < 0.02 && Math.abs(this.target - this.value) < 0.02) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

/** Runs `tick` each frame until it reports rest; call the result to wake it. */
const createLoop = (tick: (dt: number) => boolean) => {
  let frame = 0;
  let last = 0;
  const run = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    frame = tick(dt) ? requestAnimationFrame(run) : 0;
  };
  return () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  };
};

const element = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  node.setAttribute('aria-hidden', 'true');
  return node;
};

/* ---------- 1. WebGL pool -------------------------------------------------- */

const MAX_DROPS = 12;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

/* Drops are circles joined by an exponential smooth minimum, which is what
   makes the necks between them thin out slowly before they break. The surface
   normal comes from the same weights, so lighting follows the merged shape. */
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, level, sticky, scale;
uniform vec3 drops[${MAX_DROPS}];
uniform vec3 base, light, deep;

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  float sum = 0., girth = 0.;
  vec2 slope = vec2(0.);
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    if (drops[i].z <= 0.) continue;
    vec2 q = p - drops[i].xy;
    float len = max(length(q), .001);
    float w = exp(-(len - drops[i].z) / sticky);
    sum += w;
    girth += w * min(drops[i].z, 46.);
    slope += w * q / len;
  }
  if (level > 0.) {
    float a = p.x * .012 + time * .5, b = p.x * .021 - time * .37;
    float top = size.y - level - 7. * sin(a) - 4. * sin(b);
    float w = exp(-(top - p.y) / sticky);
    sum += w;
    girth += w * 46.;
    slope += w * normalize(vec2(-(.084 * cos(a) + .084 * cos(b)), -1.));
  }
  float d = -sticky * log(max(sum, 1e-20));
  slope /= max(sum, 1e-20);

  float body = smoothstep(.8, -.8, d);
  // Scaled by the local radius, so small drops are domes rather than cones.
  float depth = clamp(-d / max(girth / max(sum, 1e-20), 1.), 0., 1.);
  vec2 tilt = slope * (1. - depth) * (1. - depth * .35);
  vec3 n = normalize(vec3(tilt, sqrt(max(1. - dot(tilt, tilt), .02))));

  float up = .5 - .5 * n.y;
  vec3 color = mix(deep, base, smoothstep(.05, .75, up + depth * .18));
  color = mix(color, light, smoothstep(.62, 1.05, up) * .75);

  vec3 h1 = normalize(vec3(-.42, -.72, .82)), h2 = normalize(vec3(.6, .5, .7));
  float gloss = pow(max(dot(n, h1), 0.), 70.);
  float sheen = pow(max(dot(n, h2), 0.), 18.);
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float window = smoothstep(.34, .42, -r.y) * smoothstep(.74, .62, -r.y) * smoothstep(.62, .2, abs(r.x + .12));
  color += light * window * .34 + vec3(1.) * gloss * .85 + light * sheen * .16;

  float rim = pow(1. - n.z, 2.4);
  color = mix(color, deep * .7, rim * .55 * (1. - up));
  color += light * rim * up * .35;

  vec2 margin = min(p, size - p);
  float fade = smoothstep(0., 70., min(margin.x, margin.y));
  float glow = exp(-max(d, 0.) / 26.) * .18 * fade * (1. - body);
  float alpha = max(body, glow);
  gl_FragColor = vec4(mix(base, clamp(color, 0., 1.), body) * alpha, alpha);
}`;

type Drop = [x: number, y: number, radius: number];

interface PoolOptions {
  /** Height of the standing liquid at the bottom, in px; 0 for drops only. */
  level: number;
  /** Neck length: larger values pull longer strands. */
  sticky: number;
  /** Drop positions at time t (seconds) for a canvas of w × h px. */
  drops: (t: number, w: number, h: number) => Drop[];
  /** Radius of the drop that follows the pointer. */
  pointer: number;
}

const readColor = (name: string) => {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1);
  return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
};

const mountPool = (canvas: HTMLCanvasElement, options: PoolOptions) => {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Liquid shader:', gl.getShaderInfoLog(shader));
      return;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    size: uniform('size'),
    time: uniform('time'),
    level: uniform('level'),
    sticky: uniform('sticky'),
    scale: uniform('scale'),
    drops: uniform('drops'),
    base: uniform('base'),
    light: uniform('light'),
    deep: uniform('deep'),
  };

  let width = 0;
  let height = 0;
  const pointerX = new Spring(0, 26, 8.5);
  const pointerY = new Spring(0, 26, 8.5);
  const pointerR = new Spring(0, 40, 11);
  const data = new Float32Array(MAX_DROPS * 3);

  const paint = () => {
    gl.uniform3fv(at.base, readColor('--liquid-base'));
    gl.uniform3fv(at.light, readColor('--liquid-light'));
    gl.uniform3fv(at.deep, readColor('--liquid-deep'));
  };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, width, height);
    gl.uniform1f(at.scale, scale);
    gl.uniform1f(at.level, options.level);
    gl.uniform1f(at.sticky, options.sticky);
  };

  const draw = (t: number) => {
    if (!width || !height) return;
    data.fill(0);
    options
      .drops(t, width, height)
      .slice(0, MAX_DROPS - 1)
      .forEach((drop, index) => data.set(drop, index * 3));
    data.set([pointerX.value, pointerY.value, pointerR.value], (MAX_DROPS - 1) * 3);
    gl.uniform3fv(at.drops, data);
    gl.uniform1f(at.time, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const still = reducedMotion();
  let visible = false;
  let clock = 6;
  const wake = createLoop((dt) => {
    if (!visible || document.hidden) return false;
    clock += dt;
    for (const spring of [pointerX, pointerY, pointerR]) spring.step(dt);
    draw(clock);
    return true;
  });

  paint();
  new ResizeObserver(() => {
    resize();
    draw(clock);
  }).observe(canvas);
  new MutationObserver(() => {
    paint();
    draw(clock);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (still) return;

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(canvas);
  document.addEventListener('visibilitychange', wake);

  if (!finePointer()) return;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (!visible) return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const inside = x > 0 && y > 0 && x < width && y < height;
      if (inside && pointerR.value < 1) {
        pointerX.jump(x);
        pointerY.jump(y);
      }
      if (inside) {
        pointerX.target = x;
        pointerY.target = y;
      }
      pointerR.target = inside ? options.pointer : 0;
    },
    { passive: true },
  );
};

/* Hero: two heavy masses hang on opposite corners of the glass panel, with
   smaller drops crawling between them. */
const heroDrops = (t: number, w: number, h: number): Drop[] => {
  const unit = Math.min(w, h) / 560;
  const right = w - 118 * unit;
  const left = 104 * unit;
  const slide = (Math.sin(t * 0.21) + 1) / 2;
  const fall = (t * 0.045) % 1;
  return [
    [right + 10 * Math.sin(t * 0.5), 118 * unit + 9 * Math.cos(t * 0.43), 74 * unit],
    [right - 78 * unit + 20 * Math.sin(t * 0.37), 82 * unit + 12 * Math.sin(t * 0.61), 38 * unit],
    [right + 34 * unit + 10 * Math.cos(t * 0.33), (200 + 26 * Math.sin(t * 0.29)) * unit, 31 * unit],
    [right + 40 * unit, (200 + fall * 330) * unit, 17 * unit * Math.sin(Math.PI * fall)],
    [left + 9 * Math.cos(t * 0.41), h - 112 * unit + 10 * Math.sin(t * 0.47), 62 * unit],
    [left + 74 * unit + 18 * Math.sin(t * 0.31), h - 74 * unit + 10 * Math.cos(t * 0.53), 33 * unit],
    [left - 30 * unit, h - (178 + 22 * Math.sin(t * 0.36)) * unit, 22 * unit],
    [left + (120 + slide * (w - 330)) * unit, h - (60 + 12 * Math.sin(t * 0.9)) * unit, 19 * unit],
  ];
};

/* Contact: drops push up out of the pool, hang on a strand and sink back. */
const contactDrops = (t: number, w: number, h: number): Drop[] =>
  [0.08, 0.24, 0.41, 0.57, 0.74, 0.91].map((at, index) => {
    const rise = Math.max(0, Math.sin(t * (0.34 + index * 0.045) + index * 1.9));
    const radius = 15 + ((index * 7) % 13);
    return [at * w + 14 * Math.sin(t * 0.3 + index), h - 34 - rise * (66 + ((index * 23) % 34)), radius];
  });

/* ---------- 2. selected pill that drags a tail ----------------------------- */

const stickyIndicator = (container: HTMLElement, selector: string, isActive: (item: HTMLElement) => boolean) => {
  const items = [...container.querySelectorAll<HTMLElement>(selector)];
  if (!items.length) return;

  const track = element('span', 'goo-track');
  // Lead, neck and tail share a target but not a stiffness, so they spread
  // apart in motion and the filter draws them as one stretched drop.
  const parts = [
    { stiffness: 300, damping: 27, thin: 1 },
    { stiffness: 235, damping: 24.5, thin: 0.6 },
    { stiffness: 185, damping: 22, thin: 0.5 },
    { stiffness: 145, damping: 20, thin: 0.6 },
    { stiffness: 112, damping: 18, thin: 0.86 },
  ].map(({ stiffness, damping, thin }) => {
    const node = element('i', 'goo-drop');
    track.append(node);
    const spring = () => new Spring(0, stiffness, damping);
    return { node, thin, x: spring(), y: spring(), w: spring(), h: spring() };
  });
  container.prepend(track);
  container.classList.add('has-goo');

  const wake = createLoop((dt) => {
    let moving = false;
    for (const part of parts) {
      for (const spring of [part.x, part.y, part.w, part.h]) moving = spring.step(dt) || moving;
      const spread = Math.min(Math.hypot(part.x.velocity, part.y.velocity) / 900, 1);
      const thin = 1 - (1 - part.thin) * spread;
      const w = Math.max(part.w.value, 0);
      const h = Math.max(part.h.value * thin, 0);
      part.node.style.width = `${w}px`;
      part.node.style.height = `${h}px`;
      part.node.style.transform = `translate(${part.x.value - w / 2}px, ${part.y.value - h / 2}px)`;
    }
    // Text flips colour when the liquid is actually behind it.
    for (const { item, x, y } of centres) {
      const wet = parts.some(
        (part) =>
          part.w.value > 24 &&
          Math.abs(part.x.value - x) < part.w.value * 0.42 &&
          Math.abs(part.y.value - y) < part.h.value / 2,
      );
      item.classList.toggle('is-wet', wet);
    }
    return moving;
  });

  let centres: { item: HTMLElement; x: number; y: number }[] = [];
  const measure = () => {
    track.style.width = `${container.scrollWidth}px`;
    centres = items.map((item) => ({
      item,
      x: item.offsetLeft + item.offsetWidth / 2,
      y: item.offsetTop + item.offsetHeight / 2,
    }));
  };

  let shown: HTMLElement | null = null;
  let hovered: HTMLElement | null = null;
  const update = (instant = false) => {
    const target = hovered ?? items.find(isActive) ?? null;
    for (const part of parts) {
      if (!target) {
        part.w.target = 0;
        part.h.target = 0;
        continue;
      }
      const next = {
        x: target.offsetLeft + target.offsetWidth / 2,
        y: target.offsetTop + target.offsetHeight / 2,
        w: target.offsetWidth,
        h: target.offsetHeight,
      };
      for (const key of ['x', 'y', 'w', 'h'] as const) {
        if (instant || (!shown && (key === 'x' || key === 'y'))) part[key].jump(next[key]);
        else part[key].target = next[key];
      }
    }
    shown = target;
    wake();
  };

  if (finePointer()) {
    for (const item of items) {
      item.addEventListener('pointerenter', () => {
        hovered = item;
        update();
      });
    }
    container.addEventListener('pointerleave', () => {
      hovered = null;
      update();
    });
  }
  new MutationObserver((records) => {
    if (records.some((record) => (record.target as Element).matches(selector))) update();
  }).observe(container, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'hidden'] });
  new ResizeObserver(() => {
    measure();
    update(true);
  }).observe(container);
};

/* ---------- 3. button with a lobe that follows the pointer ----------------- */

const stickyButton = (button: HTMLElement) => {
  const goo = element('span', 'goo-button');
  const lobe = element('i', 'goo-lobe');
  goo.append(element('i', 'goo-body'), lobe);
  button.prepend(goo);
  button.classList.add('has-goo');

  const x = new Spring(0, 150, 11);
  const y = new Spring(0, 150, 11);
  const size = new Spring(0, 120, 13);
  const wake = createLoop((dt) => {
    const moving = [x, y, size].map((spring) => spring.step(dt)).some(Boolean);
    lobe.style.transform = `translate(${x.value}px, ${y.value}px) scale(${Math.max(size.value, 0)})`;
    button.style.translate = `${x.value * 0.07}px ${y.value * 0.12}px`;
    return moving;
  });

  button.addEventListener(
    'pointermove',
    (event) => {
      const box = button.getBoundingClientRect();
      // Overshoot vertically: that is where the lobe leaves the pill.
      x.target = event.clientX - box.left - box.width / 2;
      y.target = (event.clientY - box.top - box.height / 2) * 1.75;
      size.target = 1;
      wake();
    },
    { passive: true },
  );
  button.addEventListener('pointerleave', () => {
    x.target = 0;
    y.target = 0;
    size.target = 0;
    wake();
  });
};

/* ---------- 4. CSS-driven drops -------------------------------------------- */

const withDrops = (host: HTMLElement, className: string, count: number) => {
  const layer = element('span', className);
  for (let index = 0; index < count; index += 1) layer.append(document.createElement('i'));
  host.prepend(layer);
};

export const setupLiquid = () => {
  const hero = document.querySelector<HTMLCanvasElement>('[data-liquid="hero"]');
  if (hero) mountPool(hero, { level: 0, sticky: 13, drops: heroDrops, pointer: 30 });
  const contact = document.querySelector<HTMLCanvasElement>('[data-liquid="contact"]');
  if (contact) mountPool(contact, { level: 40, sticky: 12, drops: contactDrops, pointer: 24 });

  if (reducedMotion()) return;

  const nav = document.querySelector<HTMLElement>('.site-nav');
  if (nav) stickyIndicator(nav, '.nav-link', (item) => item.hasAttribute('aria-current'));
  const filters = document.querySelector<HTMLElement>('.category-filters');
  if (filters) stickyIndicator(filters, 'button', (item) => item.getAttribute('aria-pressed') === 'true');

  for (const host of document.querySelectorAll<HTMLElement>('.pipeline-steps')) withDrops(host, 'goo-flow', 3);

  if (!finePointer()) return;
  document.querySelectorAll<HTMLElement>('.btn-primary, .search-submit').forEach(stickyButton);
  for (const host of document.querySelectorAll<HTMLElement>('.work-card, .project-nav-card')) withDrops(host, 'goo-rise', 6);
};
