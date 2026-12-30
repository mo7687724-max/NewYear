'use strict';
/* ==========================================================================
   New Year Universe — 2026 → 2027
   1. Config & helpers     5. Audio (the song + effects)
   2. Procedural textures  6. Countdown
   3. Sky (background)     7. Orbit & world clocks
   4. Effects (foreground) 8. Celebration, controls, start-up
   ========================================================================== */

/* 1. Config & helpers ----------------------------------------------------- */

// Date(year, monthIndex, …) is interpreted in the visitor's own timezone.
const TARGET = new Date(2027, 0, 1, 0, 0, 0);
const YEAR_START = new Date(2026, 0, 1, 0, 0, 0);

const SECOND = 1000, MINUTE = 60 * SECOND, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const TAU = Math.PI * 2;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const pad = (n) => String(n).padStart(2, '0');
const rgba = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function splitTime(ms) {
  const s = Math.max(0, Math.ceil(ms / SECOND));
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}

/* Each scene is pure data; add another object here to add a background. */
const SCENES = [
  {
    name: 'Cosmic galaxy', accent: '#9b7bff', accent2: '#ff7ac8', rim: [150, 140, 255],
    nebula: { seed: 11, a: [34, 62, 190], b: [168, 62, 206], c: [255, 206, 240], strength: 1.1 },
    galaxy: { x: .13, y: .22, size: .3, tilt: -.5, squash: .36, core: [255, 224, 196], arm: [170, 160, 255] },
    planets: [
      { x: .94, y: .19, r: .092, seed: 4, bands: 9, calm: true, colors: [[128, 84, 62], [222, 178, 128], [255, 240, 212]], ring: [255, 222, 178], tilt: -.46 },
      { x: .08, y: .66, r: .024, seed: 9, bands: 1.4, colors: [[40, 52, 96], [120, 150, 210], [226, 236, 255]] },
    ],
  },
  {
    name: 'Ringed giant', accent: '#8d8bff', accent2: '#e58cff', rim: [170, 150, 255],
    nebula: { seed: 90, a: [26, 48, 150], b: [138, 60, 190], c: [255, 196, 226], strength: .85 },
    galaxy: { x: .1, y: .2, size: .22, tilt: .4, squash: .34, core: [255, 236, 214], arm: [150, 160, 255] },
    planets: [
      { x: 1, y: .66, r: .175, seed: 4, bands: 9, calm: true, colors: [[128, 84, 62], [222, 178, 128], [255, 240, 212]], ring: [255, 222, 178], tilt: -.46, portrait: { x: .84, y: .165, r: .1 } },
      { x: .1, y: .46, r: .013, seed: 5, bands: 1.2, colors: [[60, 66, 110], [120, 130, 190], [220, 226, 255]] },
    ],
  },
  {
    name: 'Spiral galaxy', accent: '#6f9bff', accent2: '#b58cff', rim: [110, 160, 255],
    nebula: { seed: 27, a: [16, 34, 104], b: [66, 44, 150], c: [120, 170, 255], strength: .6 },
    galaxy: { x: .5, y: .42, size: 1.25, tilt: -.32, squash: .42, core: [255, 226, 180], arm: [130, 165, 255] },
    planets: [
      { x: .93, y: .7, r: .04, seed: 14, bands: 1.6, colors: [[24, 44, 92], [66, 128, 190], [230, 244, 255]] },
    ],
  },
  {
    name: 'Emerald drift', accent: '#4fd6c4', accent2: '#7d9bff', rim: [90, 220, 210],
    nebula: { seed: 43, a: [10, 52, 96], b: [22, 142, 138], c: [190, 255, 214], strength: .95 },
    galaxy: { x: .86, y: .2, size: .26, tilt: .6, squash: .3, core: [230, 255, 240], arm: [120, 220, 230] },
    planets: [
      { x: .09, y: .3, r: .1, seed: 21, bands: 1.7, colors: [[8, 34, 66], [28, 112, 128], [214, 250, 232]] },
      { x: .2, y: .16, r: .016, seed: 5, bands: 1.2, colors: [[70, 66, 80], [150, 146, 160], [230, 226, 236]] },
    ],
  },
  {
    name: 'Golden dawn', accent: '#ff9d5c', accent2: '#ff6f91', rim: [255, 176, 110],
    nebula: { seed: 68, a: [92, 24, 72], b: [204, 82, 48], c: [255, 196, 120], strength: .82 },
    galaxy: { x: .82, y: .2, size: .3, tilt: .35, squash: .5, core: [255, 244, 214], arm: [255, 180, 130] },
    planets: [
      { x: .08, y: .28, r: .075, seed: 33, bands: 6, colors: [[84, 32, 34], [204, 116, 62], [255, 226, 176]], ring: [255, 206, 140], tilt: .5 },
      { x: .93, y: .64, r: .03, seed: 40, bands: 1.5, colors: [[60, 26, 50], [168, 74, 92], [255, 196, 180]] },
    ],
  },
];

/* 2. Procedural textures -------------------------------------------------- */

function seededRandom(seed) {
  let s = seed * 7919 + 1;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fractal value noise, returns fbm(x, y, octaves) in 0..1. */
function createNoise(seed) {
  const rnd = seededRandom(seed);
  const table = Float32Array.from({ length: 65536 }, rnd);
  const at = (x, y) => table[((y & 255) << 8) | (x & 255)];
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    return mix(mix(at(xi, yi), at(xi + 1, yi), fx), mix(at(xi, yi + 1), at(xi + 1, yi + 1), fx), fy);
  };
  return (x, y, octaves = 5) => {
    let sum = 0, amp = .5, total = 0;
    for (let i = 0; i < octaves; i++) {
      sum += noise(x, y) * amp;
      total += amp;
      amp *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7;
    }
    return sum / total;
  };
}

/** Domain-warped gas with ridged filaments and dust, returned as ImageData. */
function computeNebula({ seed, a, b, c, strength }, aspect, long) {
  const w = Math.round(aspect >= 1 ? long : long * aspect), h = Math.round(aspect >= 1 ? long / aspect : long);
  const img = new ImageData(w, h);
  const fbm = createNoise(seed);
  const scale = 3.6 / long;
  const tone = (v) => 245 * (1 - Math.exp(-v / 190));     // highlights roll off, never clip

  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      const u = x * scale, v = y * scale;
      const qx = fbm(u + 3.1, v + 1.7, 3), qy = fbm(u + 8.3, v + 2.8, 3);
      const f = fbm(u + 1.7 * qx, v + 1.7 * qy, 7);
      const fold = 1 - Math.abs(fbm(u * 2.4 + 2 * qy + 60, v * 2.4 + 2 * qx, 6) * 2 - 1);  // bright creases
      const dust = fbm(u * 2.1 + 1.4 * qy, v * 2.1 + 40, 6);

      // Gas gathers in a diagonal river and thins out behind the countdown.
      const nx = x / w - .5, ny = y / h - .5;
      const band = Math.exp(-Math.pow((ny + nx * .6 + (qx - .5) * .7) * 2.3, 2));
      const centre = 1 - .8 * Math.exp(-(nx * nx * 4.5 + ny * ny * 8));
      let d = clamp((f - .34) * 2.9) * mix(.3, 1.2, band) * centre * strength;
      d *= 1 - .86 * clamp((dust - .49) * 6);
      d *= .5 + .85 * Math.pow(fold, 3);

      const hot = Math.pow(clamp((f - .47) * 3.6), 2) * (.4 + fold * fold) * d * 1.25;
      const hue = clamp((qx - .34) * 3.1);
      const grain = (Math.random() - .5) * 4;   // dithering hides gradient banding
      const red = tone(mix(a[0], b[0], hue) * d + c[0] * hot);
      const green = tone(mix(a[1], b[1], hue) * d + c[1] * hot * .8);
      const blue = tone(mix(a[2], b[2], hue) * d + c[2] * hot);
      const grey = (red + green + blue) / 3, vivid = 1.4;    // restore colour lost to the roll-off
      img.data[i]     = 5 + grey + (red - grey) * vivid + grain;
      img.data[i + 1] = 4 + grey + (green - grey) * vivid + grain;
      img.data[i + 2] = 16 + grey + (blue - grey) * vivid + grain;
      img.data[i + 3] = 255;
    }
  }
  return img;
}

/** Pixels of a shaded sphere with a noise surface and atmosphere. */
function computeSphere({ seed, bands, colors, ring, tilt = 0, calm = false }, R) {
  const fbm = createNoise(seed);
  const img = new ImageData(R * 2, R * 2);
  const L = [-.58, -.5, .64];
  const [dark, mid, light] = colors;
  const ct = Math.cos(tilt), st = Math.sin(tilt);

  for (let py = 0, i = 0; py < R * 2; py++) {
    for (let px = 0; px < R * 2; px++, i += 4) {
      const x = (px + .5) / R - 1, y = (py + .5) / R - 1;
      const r = Math.hypot(x, y);
      if (r >= 1) continue;
      const z = Math.sqrt(1 - r * r);
      const tx = x * ct + y * st, ty = y * ct - x * st;     // surface follows axial tilt
      const gas = bands > 3;
      const warp = fbm(tx * 2 / (z + .5) + 5, ty * 3 + 5, 4) - .5;
      const n = calm      // straight, finely layered bands like Saturn's
        ? fbm(4 + warp * .25, (ty + tx * tx * .1) * bands + warp * .35 + 20, 5)
        : gas
        ? fbm(warp * 1.1 + 4, ty * bands + warp * 1.6 + 20, 4)
        : fbm(tx * bands / (z + .6) + warp * 1.5 + 9, ty * bands + warp + 30, 6);
      const t = clamp((n - .28) * 2.1);
      const lit = clamp(x * L[0] + y * L[1] + z * L[2] + .06);
      let shade = Math.pow(lit, .85) * 1.12 + .012;
      if (ring) {                                            // soft shadow cast by the rings
        const q = Math.hypot(tx, (ty + .13) / .24);
        shade *= 1 - .5 * clamp((q - 1.3) * 5) * clamp((2.2 - q) * 5) * clamp((ty + .1) * 6);
      }
      const rim = Math.pow(1 - z, 3) * lit * 1.4;
      for (let k = 0; k < 3; k++) {
        const base = t < .5 ? mix(dark[k], mid[k], t * 2) : mix(mid[k], light[k], t * 2 - 1);
        img.data[i + k] = base * shade + light[k] * rim;
      }
      img.data[i + 3] = 255 * clamp((1 - r) * R);
    }
  }
  return img;
}

/**
 * Runs the per-pixel functions in a worker, so painting never blocks a frame.
 * Falls back to the main thread where workers are unavailable.
 */
const painter = {
  tasks: { computeNebula, computeSphere },
  pending: new Map(),
  nextId: 0,

  run(task, ...args) {
    this.worker ??= this.start();
    if (!this.worker) return Promise.resolve(this.tasks[task](...args));
    return new Promise((resolve) => {
      this.pending.set(++this.nextId, resolve);
      this.worker.postMessage({ id: this.nextId, task, args });
    });
  },

  start() {
    try {
      const source = `const mix = ${mix}; const clamp = ${clamp};
        ${seededRandom} ${createNoise} ${computeNebula} ${computeSphere}
        const tasks = { computeNebula, computeSphere };
        onmessage = ({ data: { id, task, args } }) => postMessage({ id, result: tasks[task](...args) });`;
      const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
      worker.onmessage = ({ data: { id, result } }) => { this.pending.get(id)(result); this.pending.delete(id); };
      return worker;
    } catch {
      return false;
    }
  },
};

/** Sphere plus halo and rings, as a ready-to-draw sprite. */
async function paintPlanet(planet, radius) {
  const { seed, colors, ring, tilt = 0 } = planet;
  const R = Math.max(8, Math.round(radius));
  const ball = makeCanvas(R * 2, R * 2);
  ball.getContext('2d').putImageData(await painter.run('computeSphere', planet, R), 0, 0);
  const fbm = createNoise(seed), light = colors[2];

  const size = R * (ring ? 5 : 3);
  const sprite = makeCanvas(size, size);
  const ctx = sprite.getContext('2d');
  ctx.translate(size / 2, size / 2);

  const halo = ctx.createRadialGradient(-R * .12, -R * .1, R * .9, -R * .12, -R * .1, R * 1.42);
  halo.addColorStop(0, rgba(light, .2));
  halo.addColorStop(.4, rgba(light, .06));
  halo.addColorStop(1, rgba(light, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-size / 2, -size / 2, size, size);

  const drawRing = (front) => {
    ctx.save();
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.rect(-size, front ? 0 : -size, size * 2, size);
    ctx.clip();
    ctx.scale(1, .24);
    ctx.lineWidth = R * .0095;
    for (let q = 1.26; q < 2.3; q += .008) {
      const gap = q > 1.86 && q < 1.93 ? .08 : 1;
      ctx.strokeStyle = rgba(ring, gap * clamp(.12 + 1.5 * (fbm(q * 34, 3, 4) - .22)) * clamp((2.32 - q) * 6) * clamp((q - 1.2) * 4));
      ctx.beginPath();
      ctx.arc(0, 0, R * q, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (ring) drawRing(false);
  ctx.drawImage(ball, -R, -R);
  if (ring) drawRing(true);
  return sprite;
}

/** Spiral galaxy seen from above; tilted and rotated when drawn. */
function paintGalaxy({ core, arm }, size) {
  const S = Math.round(size), half = S / 2;
  const sprite = makeCanvas(S, S);
  const ctx = sprite.getContext('2d');
  const rnd = seededRandom(S % 97 + 3);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  ctx.translate(half, half);
  ctx.globalCompositeOperation = 'lighter';

  const glow = (r, color, alpha) => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(.35, rgba(color, alpha * .3));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-half, -half, S, S);
  };
  glow(half * .95, arm, .2);
  glow(half * .42, core, .55);

  const puff = glowSprite(arm), count = Math.round(clamp(S * 11, 2500, 13000));
  for (let i = 0; i < count; i++) {
    const t = Math.pow(rnd(), .72);
    const spread = gauss() * (.1 + t * .26);
    const angle = (i % 2) * Math.PI + (i % 7 === 0 ? 1.4 : 0) + t * 6.6 + spread * 2.4;
    const r = half * .92 * (t + spread * .12);
    const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
    const fade = 1 - clamp(t * 1.02);
    if (i % 9 === 0) {
      const p = S * rnd() * .05 + S * .015;
      ctx.globalAlpha = .13 * fade + .02;
      ctx.drawImage(puff, x - p, y - p, p * 2, p * 2);
    } else {
      const s = rnd() < .04 ? 2 : 1;
      ctx.globalAlpha = (.18 + rnd() * .6) * (fade * .8 + .2);
      ctx.fillStyle = rgba(rnd() < 1 - t ? core : arm);
      ctx.fillRect(x, y, s, s);
    }
  }
  ctx.globalAlpha = 1;
  glow(half * .15, [255, 250, 240], .9);
  return sprite;
}

/** Small soft light, reused everywhere instead of the slow ctx.shadowBlur. */
const glowCache = new Map();
function glowSprite(color) {
  const key = color.join();
  if (!glowCache.has(key)) {
    const c = makeCanvas(64, 64), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(color, 1));
    g.addColorStop(.2, rgba(color, .55));
    g.addColorStop(.5, rgba(color, .13));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    glowCache.set(key, c);
  }
  return glowCache.get(key);
}

/** Billowing smoke: soft noise inside a round falloff. */
const smokeCache = new Map();
function smokeSprite(color) {
  const key = color.join();
  if (!smokeCache.has(key)) {
    const N = 128, c = makeCanvas(N, N), ctx = c.getContext('2d'), img = ctx.createImageData(N, N);
    const fbm = createNoise(color[0] + 3);
    for (let y = 0, i = 0; y < N; y++) {
      for (let x = 0; x < N; x++, i += 4) {
        const d = Math.hypot(x - N / 2, y - N / 2) / (N / 2);
        const puff = clamp((fbm(x / 22, y / 22, 5) - .4) * 3.4) * clamp((1 - d) * 1.8);
        img.data[i] = color[0]; img.data[i + 1] = color[1]; img.data[i + 2] = color[2];
        img.data[i + 3] = 255 * puff;
      }
    }
    ctx.putImageData(img, 0, 0);
    smokeCache.set(key, c);
  }
  return smokeCache.get(key);
}

/* 3. Sky: star flight, galaxy, planets, shooting stars, horizon ----------- */

class Sky {
  constructor(canvas, nebulae) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.nebulae = nebulae;
    this.front = 0;
    this.index = 0;
    this.assets = new Map();
    this.current = null;      // { scene, galaxy, planets } once painted
    this.previous = null;
    this.fade = 1;
    this.time = 0;
    this.speed = 1;           // eased towards targetSpeed: warp in the last seconds
    this.targetSpeed = 1;
    this.dawn = .35;          // brightness of the light behind the horizon
    this.look = { x: 0, y: 0, tx: 0, ty: 0 };
    this.meteors = [];
    this.nextMeteor = 2;
    this.quality = 1;
    this.resize();
  }

  get scene() { return SCENES[this.index]; }

  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.setResolution();
    this.unit = Math.sqrt(this.w * this.h);
    this.assets.clear();
    this.buildStars();
    this.buildHorizon();
    this.showScene();
  }

  /** Cheap to change at any time: artwork is kept, only the canvas is resized. */
  setResolution() {
    this.dpr = Math.min(devicePixelRatio || 1, 1.5) * this.quality;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
  }

  buildStars() {
    const count = Math.round(clamp(this.w * this.h / 1500, 260, 800));
    const tints = [[255, 255, 255], [255, 255, 255], [150, 185, 255], [200, 215, 255], [255, 190, 140], [222, 170, 255]];
    this.stars = Array.from({ length: count }, () => ({
      x: rand(-1, 1), y: rand(-1, 1), z: rand(.08, 1),
      size: Math.random() < .07 ? rand(1.5, 2.4) : rand(.7, 1.5),
      phase: rand(0, TAU), tint: pick(tints),
    }));
    this.stars.forEach((s) => { s.css = rgba(s.tint); s.glow = glowSprite(s.tint); });

    // Distant stars barely move, so they are painted once and drawn as an image.
    const far = this.farStars = makeCanvas((this.w + 40) * this.dpr, (this.h + 40) * this.dpr);
    const ctx = far.getContext('2d');
    for (let i = Math.round(clamp(this.w * this.h / 900, 400, 2200)); i > 0; i--) {
      const x = rand(0, far.width), y = rand(0, far.height), tint = pick(tints);
      const bright = Math.pow(Math.random(), 3), s = (.7 + bright * 1.3) * this.dpr;
      ctx.globalAlpha = .25 + bright * .75;
      ctx.fillStyle = rgba(tint);
      ctx.fillRect(x, y, s, s);
      if (bright > .8) ctx.drawImage(glowSprite(tint), x - s * 4, y - s * 4, s * 9, s * 9);
    }
  }

  /** Paints a scene once and remembers it. */
  load(scene) {
    if (!this.assets.has(scene)) {
      const nebula = painter.run('computeNebula', scene.nebula, this.w / this.h, PHONE ? 720 : 960);
      const planets = Promise.all(scene.planets.map(async (planet) => {
        const spot = this.place(planet), scale = this.dpr;
        const sprite = await paintPlanet(planet, spot.r * this.unit * scale);
        return { ...spot, sprite, size: sprite.width / scale };
      }));
      this.assets.set(scene, Promise.all([nebula, planets]).then(([gas, list]) => ({
        scene, nebula: gas, planets: list,
        galaxy: paintGalaxy(scene.galaxy, Math.min(1200, this.unit * scene.galaxy.size * this.dpr)),
      })));
    }
    return this.assets.get(scene);
  }

  async showScene() {
    const scene = this.scene, job = this.job = (this.job ?? 0) + 1;
    const ready = await this.load(scene);
    if (job !== this.job) return;                         // another scene was chosen meanwhile
    this.previous = this.current;
    this.current = ready;
    this.fade = REDUCED ? 1 : 0;

    this.front = 1 - this.front;
    const layer = this.nebulae[this.front];
    layer.width = ready.nebula.width; layer.height = ready.nebula.height;
    layer.getContext('2d').putImageData(ready.nebula, 0, 0);
    this.nebulae.forEach((n) => n.classList.toggle('is-on', n === layer));
    document.documentElement.style.setProperty('--accent', scene.accent);
    document.documentElement.style.setProperty('--accent-2', scene.accent2);
    this.buildHorizon();
    if (REDUCED) this.draw(0);

    // Prepare the next background quietly, so switching is instant.
    setTimeout(() => this.load(SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length]), 1500);
  }

  nextScene() {
    this.index = (this.index + 1) % SCENES.length;
    this.showScene();
    return this.scene.name;
  }

  /** The night side of a planet, with city lights and a lit atmosphere. */
  buildHorizon() {
    const { w, h, dpr } = this;
    const H = h * .5;
    const c = makeCanvas(w * dpr, H * dpr), ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const R = Math.max(w * 1.25, 900), top = H * .56, cx = w / 2, cy = top + R;
    const rim = this.scene.rim, air = Math.min(130, h * .15);

    const atmosphere = ctx.createRadialGradient(cx, cy, R - 4, cx, cy, R + air);
    atmosphere.addColorStop(0, rgba(rim, .75));
    atmosphere.addColorStop(.12, rgba(rim, .34));
    atmosphere.addColorStop(.45, rgba(rim, .09));
    atmosphere.addColorStop(1, rgba(rim, 0));
    ctx.fillStyle = atmosphere;
    ctx.fillRect(0, 0, w, H);

    const across = ctx.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, 'rgba(0,0,0,.12)');
    across.addColorStop(.5, '#000');
    across.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = across;
    ctx.fillRect(0, 0, w, H);

    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    const ground = ctx.createLinearGradient(0, top, 0, H);
    ground.addColorStop(0, '#0b0a22');
    ground.addColorStop(1, '#04030d');
    ctx.fillStyle = ground;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const rnd = seededRandom(12), light = glowSprite([255, 196, 120]);
    for (let i = 0; i < 34; i++) {
      const x = rnd() * w, depth = rnd();
      const y = cy - Math.sqrt(R * R - (x - cx) ** 2) + 8 + depth * (H - top) * .85;
      const reach = (10 + rnd() * 34) * (.4 + depth);
      for (let k = 0; k < 16; k++) {
        const px = x + (rnd() + rnd() - 1) * reach * 2, py = y + (rnd() + rnd() - 1) * reach * .4;
        const s = 1.2 + rnd() * 2.6;
        ctx.globalAlpha = .25 + rnd() * .6;
        ctx.drawImage(light, px - s, py - s, s * 2, s * 2);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    const edge = ctx.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, rgba(rim, .05));
    edge.addColorStop(.35, rgba(rim, .7));
    edge.addColorStop(.5, '#fff4dc');
    edge.addColorStop(.65, rgba(rim, .7));
    edge.addColorStop(1, rgba(rim, .05));
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
    this.horizon = { canvas: c, height: H, top };
  }

  lookAt(nx, ny) { this.look.tx = nx; this.look.ty = ny; }

  update(dt) {
    this.time += dt;
    this.speed += (this.targetSpeed - this.speed) * Math.min(1, dt * 1.2);
    this.look.x += (this.look.tx - this.look.x) * Math.min(1, dt * 2.5);
    this.look.y += (this.look.ty - this.look.y) * Math.min(1, dt * 2.5);
    if (this.fade < 1) this.fade = Math.min(1, this.fade + dt / 1.6);

    this.nextMeteor -= dt;
    if (this.nextMeteor <= 0) {
      this.nextMeteor = rand(2.5, 7);
      const dir = Math.random() < .5 ? 1 : -1, v = rand(520, 900), a = rand(.25, .6);
      this.meteors.push({ x: this.w * (dir > 0 ? rand(-.05, .6) : rand(.4, 1.05)), y: rand(-20, this.h * .35), vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, life: 1 });
    }
    this.meteors = this.meteors.filter((m) => {
      m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt / 1.1;
      return m.life > 0;
    });
  }

  draw(dt) {
    const { ctx, w, h, look } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Past the hero, dim the scenery so the text on top stays readable.
    this.away = clamp(scrollY / (h * .7));
    if (this.away > 0) {
      ctx.fillStyle = `rgba(4,3,13,${this.away * .55})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.farStars, -20 - look.x * 8, -20 - look.y * 8, w + 40, h + 40);
    if (this.fade < 1 && this.previous) this.drawGalaxy(this.previous, 1 - this.fade);
    if (this.current) this.drawGalaxy(this.current, this.fade);
    this.drawStars(dt);
    this.drawMeteors();
    ctx.globalCompositeOperation = 'source-over';
    if (this.fade < 1 && this.previous) this.drawPlanets(this.previous, 1 - this.fade);
    if (this.current) this.drawPlanets(this.current, this.fade);
    this.drawHorizon();
    ctx.globalAlpha = 1;
  }

  /** On portrait screens, lift upper objects clear of the title. */
  placeY(y) { return this.h > this.w * 1.15 && y < .4 ? y * .66 : y; }

  place(p) {
    const o = this.h > this.w * 1.15 ? p.portrait ?? { y: this.placeY(p.y) } : {};
    return { x: p.x, y: p.y, r: p.r, ...o };
  }

  drawGalaxy({ scene, galaxy }, alpha) {
    const { ctx, w, h, look } = this, g = scene.galaxy;
    const size = this.unit * g.size;
    ctx.save();
    ctx.globalAlpha = alpha * (g.size > 1 ? .8 : .95) * (1 - this.away * .85);
    ctx.translate(g.x * w - look.x * 10, this.placeY(g.y) * h - look.y * 10 - scrollY * .06);
    ctx.rotate(g.tilt);
    ctx.scale(1, g.squash);
    ctx.rotate(this.time * .018);
    ctx.drawImage(galaxy, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  drawPlanets({ planets }, alpha) {
    const { ctx, w, h, look } = this;
    ctx.globalAlpha = alpha * (1 - this.away * .85);
    planets.forEach((p, i) => {
      const size = p.size, depth = 14 + p.r * 260;
      const x = p.x * w - look.x * depth + Math.sin(this.time * .11 + i * 2) * 7;
      const y = p.y * h - look.y * depth + Math.sin(this.time * .17 + i) * 11 - scrollY * (.1 + p.r * 2);
      ctx.drawImage(p.sprite, x - size / 2, y - size / 2, size, size);
    });
  }

  drawStars(dt) {
    const { ctx, w, h, look } = this;
    const cx = w / 2 - look.x * 26, cy = h * .46 - look.y * 26;
    const spread = Math.max(w, h) * .55, step = dt * .012 * this.speed;
    const warp = clamp((this.speed - 3) / 25);
    for (const s of this.stars) {
      s.z -= step;
      if (s.z <= .06) { s.z = 1; s.x = rand(-1, 1); s.y = rand(-1, 1); }
      const x = cx + s.x * spread / s.z, y = cy + s.y * spread / s.z;
      if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
      const near = clamp((1 - s.z) * 3);                     // fade in when recycled
      const twinkle = .72 + .28 * Math.sin(this.time * 1.8 + s.phase);
      const size = s.size * (.65 + (1 - s.z) * .9);
      ctx.globalAlpha = near * twinkle;
      if (warp > 0) {
        const z2 = s.z + .012 + warp * .075;
        ctx.strokeStyle = s.css;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(cx + s.x * spread / z2, cy + s.y * spread / z2);
        ctx.stroke();
      } else if (s.size > 1.4) {
        const g = size * 5;
        ctx.drawImage(s.glow, x - g, y - g, g * 2, g * 2);
      } else {
        ctx.fillStyle = s.css;
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  drawMeteors() {
    const { ctx } = this;
    for (const m of this.meteors) {
      const tx = m.x - m.vx * .2, ty = m.y - m.vy * .2;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, '#fff');
      g.addColorStop(.25, 'rgba(200,190,255,.6)');
      g.addColorStop(1, 'rgba(160,140,255,0)');
      ctx.globalAlpha = Math.sin(m.life * Math.PI);
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.drawImage(glowSprite([225, 220, 255]), m.x - 9, m.y - 9, 18, 18);
    }
  }

  drawHorizon() {
    const { ctx, w, h, horizon } = this;
    const y = h - horizon.height + 9 + scrollY * .35 - this.look.y * 8;
    if (y > h) return;
    const reach = Math.min(w * .75, 900), top = y + horizon.top;
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(w / 2, top);
    ctx.scale(1, .3);
    ctx.globalAlpha = this.dawn;
    ctx.drawImage(glowSprite([255, 176, 96]), -reach, -reach, reach * 2, reach * 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(horizon.canvas, 0, y, w, horizon.height);
  }
}

/* 4. Effects: cursor stars, fireworks, confetti --------------------------- */

const FIREWORK_COLORS = [[255, 203, 125], [255, 160, 80], [176, 124, 255], [255, 122, 200], [120, 180, 255], [255, 240, 214], [130, 240, 214]];
const CONFETTI_COLORS = ['#ffcb7d', '#fff1cf', '#9b7bff', '#ff7ac8', '#6fc6ff', '#ff9d4d'];

/* Colour along a trail, from the burst's centre to its tips */
const TRAIL_PALETTES = [
  [[255, 150, 60], [255, 206, 120], [255, 240, 205]],     // gold (listed twice: most common)
  [[255, 150, 60], [255, 206, 120], [255, 240, 205]],
  [[255, 176, 84], [255, 196, 130], [255, 84, 170]],      // gold with pink tips
  [[255, 120, 60], [255, 170, 90], [255, 214, 120]],      // amber
  [[150, 80, 255], [205, 130, 255], [255, 200, 250]],     // violet
  [[70, 110, 255], [130, 175, 255], [235, 240, 255]],     // blue
  [[255, 190, 100], [190, 240, 130], [130, 255, 160]],    // green tips
];
const GOLD_TRAIL = [[255, 140, 50], [255, 180, 92], [255, 200, 124]];
const PINK_TIP = [255, 50, 180], BLUE_TIP = [105, 115, 255], VIOLET_TIP = [200, 80, 255];

/* The opening picture. x, y: 0..1 of the screen; r: ray length, relative to screen size */
const OPENING = [
  { at: .1, x: .447, y: .4, type: 'grand', r: .37 },
  { at: .5, x: .62, y: .69, type: 'star', r: .115, palette: [[255, 196, 120], [255, 206, 124], [255, 176, 80]] },
  { at: .65, x: .177, y: .88, type: 'star', r: .11, palette: [[255, 170, 40], [255, 176, 40], [255, 146, 20]] },
  { at: .8, x: .845, y: .89, type: 'star', r: .145, palette: [[255, 180, 70], [255, 190, 70], [250, 190, 60]] },
  { at: .35, x: .3, y: .75, type: 'star', r: .115, palette: [[255, 100, 50], [255, 150, 90], [255, 180, 120]] },
  { at: .3, x: .07, y: .76, type: 'dots', r: .15, color: [255, 70, 40] },
  { at: .55, x: .91, y: .66, type: 'dots', r: .125, color: [165, 85, 255] },
  { at: 1, x: .545, y: 1.01, type: 'star', r: .1, palette: [[90, 60, 255], [130, 110, 255], [190, 150, 255]] },
  { at: 1.1, x: .31, y: 1.02, type: 'star', r: .065, palette: [[20, 150, 60], [70, 220, 100], [130, 255, 140]] },
  { at: 1.05, x: .69, y: 1.01, type: 'star', r: .08, palette: [[230, 20, 60], [255, 60, 90], [255, 110, 130]] },
];
const EXPOSURE = 3.4;         // seconds the opening's light builds up before it fades

const PHONE = innerWidth < 768;
const TRAIL_STEPS = PHONE ? 8 : 13, MAX_BURSTS = PHONE ? 11 : 16;
const DRAG = 1.35;

class Effects {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Firework rays live on their own layer: only the moving tips are drawn and
    // the light they leave behind fades, instead of redrawing every ray.
    this.glow = canvas.cloneNode();
    this.glow.id = 'fxGlow';
    canvas.after(this.glow);          // above the smoke, so burst centres stay white-hot
    this.glowCtx = this.glow.getContext('2d');
    this.glowLeft = 0;           // seconds until the layer is completely dark
    this.fadeClock = 0;
    this.trail = [];
    this.rockets = [];
    this.bursts = [];
    this.flashes = [];
    this.confetti = [];
    this.onExplode = () => {};
    this.dirty = false;
    this.show = null;
    this.resize();
  }

  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 1.5);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.glow.width = this.w;
    this.glow.height = this.h;
  }

  /* Cursor ---------------------------------------------------------------- */
  pointer(x, y) {
    const last = this.lastPointer;
    if (last && Math.hypot(x - last.x, y - last.y) < 9) return;
    this.lastPointer = { x, y };
    if (this.trail.length > 90) this.trail.shift();
    this.trail.push({ x: x + rand(-5, 5), y: y + rand(-5, 5), vx: rand(-16, 16), vy: rand(-10, 26), r: rand(2, 6), spin: rand(0, 1.5), life: 1, color: pick([[255, 214, 150], [190, 165, 255], [255, 255, 255]]) });
  }

  /* Fireworks ------------------------------------------------------------- */
  launch(x = rand(.12, .88) * this.w, targetY = (PHONE ? rand(.07, .24) : rand(.08, .4)) * this.h, burst = {}) {
    const gravity = 420, rise = this.h - targetY;
    this.rockets.push({ x, y: this.h, vx: rand(-35, 35), vy: -Math.sqrt(2 * gravity * rise), g: gravity, burst });
  }

  explode(x, y, { color = pick(FIREWORK_COLORS), type, r = rand(.13, .24), scale = 1, palette = pick(TRAIL_PALETTES) } = {}) {
    type ??= pick(['grand', 'grand', 'star', 'star', 'willow', 'dots', 'ring']);
    const radius = r * scale * this.unit * 1.3, speed = radius * DRAG;     // drag stops a ray after speed / DRAG
    const solid = [color, color, color];

    if (type === 'grand') {            // long gold rays ending in pink, blue and violet
      this.addBurst(x, y, { rays: 120, speed: speed * 1.12, shell: .42, palette: GOLD_TRAIL, tips: [PINK_TIP, BLUE_TIP, VIOLET_TIP], life: 3.6, g: radius * .13, width: 1.15 });
    } else if (type === 'star') {      // dense, even, very bright rays
      this.addBurst(x, y, { rays: 84, speed: speed * 1.1, shell: .8, palette, life: 2.4, g: radius * .08, width: 1.3 });
    } else if (type === 'willow') {
      this.addBurst(x, y, { rays: 90, speed: speed * 1.1, shell: .45, palette: GOLD_TRAIL, life: 3.2, g: radius * .34 });
    } else if (type === 'dots') {      // glowing points with faint ember tails
      this.addBurst(x, y, { rays: 90, speed: speed * 1.15, shell: .5, palette: solid, life: 3, g: radius * .16, width: .55, beads: glowSprite(color) });
    } else {
      this.addBurst(x, y, { rays: 60, speed: speed * 1.1, shell: 1, flat: rand(.35, .9), palette: solid, life: 1.9, streak: .2, g: radius * .2 });
      this.addBurst(x, y, { rays: 60, speed: speed * .65, shell: .3, palette, life: 1.9, g: radius * .2 });
    }
    this.flash(x, y, radius, palette[0]);
    this.onExplode(x / this.w);
  }

  /** A quick flash plus violet smoke that hangs in the air. */
  flash(x, y, radius, color) {
    this.flashes.push({ x, y, life: 1, decay: 1.6, alpha: .7, r: radius * .95, sprite: glowSprite(color) });
    this.flashes.push({
      x: x + rand(-.4, .4) * radius, y: y + rand(-.3, .3) * radius, life: 1, decay: .22, alpha: .55, r: radius * rand(.7, 1),
      sprite: smokeSprite(pick([[190, 40, 220], [120, 40, 230], [230, 60, 150]])),
    });
  }

  /** `shell` 1 puts every ray on the rim; lower values fill the inside. */
  addBurst(x, y, { rays, speed, shell, flat = 1, palette, tips = [null], life, streak = 0, g, width = 1, beads = null }) {
    if (PHONE) rays = Math.round(rays * .6);
    // Rays sharing a tip colour form one group, drawn with a few strokes in all.
    const groups = tips.map((tip) => ({
      velocity: [],
      colors: Array.from({ length: TRAIL_STEPS }, (_, j) => {
        const along = j / (TRAIL_STEPS - 1), t = along * 2, k = Math.min(1, Math.floor(t));
        const rgb = tip && along > .72 ? tip : palette[k].map((c, n) => Math.round(mix(c, palette[k + 1][n], t - k)));
        const low = Math.min(...rgb);
        return {
          core: rgba(rgb.map((c) => Math.round(mix(c, 255, .18)))),            // hot centre line
          halo: rgba(rgb.map((c) => Math.round((c - low) * (c === Math.max(...rgb) ? 1 : .58)))),   // pure, saturated colour
        };
      }),
    }));
    for (let i = 0; i < rays; i++) {
      const a = (i + rand(-.4, .4)) / rays * TAU, v = speed * mix(shell, 1, Math.sqrt(Math.random()));
      pick(groups).velocity.push([Math.cos(a) * v, Math.sin(a) * v * flat]);
    }
    if (this.bursts.length >= MAX_BURSTS) this.bursts.shift();
    this.bursts.push({ x, y, groups, life, streak, g, width, beads, core: glowSprite(palette[0]), size: speed * .11, age: 0 });
  }

  get unit() { return Math.sqrt(this.w * this.h); }

  /* Confetti -------------------------------------------------------------- */
  popConfetti(count = 90) {
    if (innerWidth < 768) count = Math.round(count * .55);
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0, a = rand(.75, 1.35), v = rand(.65, 1.35) * Math.min(this.h, 1000);
      this.addConfetti(left ? -10 : this.w + 10, this.h * .85, Math.cos(a) * v * (left ? 1 : -1), -Math.sin(a) * v);
    }
  }

  addConfetti(x, y, vx, vy) {
    if (this.confetti.length > 260) return;
    this.confetti.push({ x, y, vx, vy, w: rand(5, 10), h: rand(8, 15), rot: rand(0, TAU), vr: rand(-6, 6), flip: rand(0, TAU), vf: rand(4, 10), color: pick(CONFETTI_COLORS) });
  }

  /* Show control ---------------------------------------------------------- */
  startShow() {
    this.stopShow();
    if (REDUCED) return;
    this.bursts.length = 0;
    this.glowCtx.clearRect(0, 0, this.w, this.h);
    this.show = { time: 0, nextRocket: EXPOSURE - .6, nextConfetti: 2, opening: [...OPENING] };
    this.popConfetti(130);
  }

  stopShow() {
    this.show = null;
    this.rockets.length = 0;
    this.dirty = true;
  }

  runShow(dt) {
    const s = this.show;
    s.time += dt;
    s.nextRocket -= dt;
    s.nextConfetti -= dt;

    // First the full picture, then steady fireworks that calm down after a while
    while (s.opening[0]?.at <= s.time) {
      const b = s.opening.shift();
      this.explode(b.x * this.w, b.y * this.h, b);
    }
    if (s.nextRocket <= 0) {
      this.launch();
      s.nextRocket = s.time < 28 ? rand(.45, .95) : rand(1.1, 2.4);
    }
    if (s.nextConfetti <= 0) {
      if (s.time < 28) this.popConfetti(60);
      s.nextConfetti = 6;
    }
    if (Math.random() < dt * (s.time < 28 ? 14 : 6)) this.addConfetti(rand(0, this.w), -20, rand(-30, 30), rand(40, 120));
  }

  /* Frame ----------------------------------------------------------------- */
  frame(dt) {
    if (this.show) this.runShow(dt);
    const busy = this.trail.length || this.rockets.length || this.bursts.length || this.glowLeft > 0 || this.flashes.length || this.confetti.length;
    if (!busy && !this.dirty) return;                 // nothing on screen: no work
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this.dirty = Boolean(busy);

    ctx.globalCompositeOperation = 'lighter';
    this.drawFlashes(dt);
    this.drawRockets(dt);
    this.drawBursts(dt);
    this.drawTrail(dt);
    ctx.globalCompositeOperation = 'source-over';
    this.drawConfetti(dt);
    ctx.globalAlpha = 1;
  }

  drawTrail(dt) {
    const { ctx } = this;
    this.trail = this.trail.filter((p) => (p.life -= dt * 1.15) > 0);
    for (const p of this.trail) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      const r = p.r * p.life, g = r * 2.6, a = p.spin + p.life;
      ctx.globalAlpha = p.life * .75;
      ctx.drawImage(glowSprite(p.color), p.x - g, p.y - g, g * 2, g * 2);
      ctx.fillStyle = rgba(p.color);
      ctx.beginPath();                                // four-pointed star
      for (let i = 0; i < 8; i++) {
        const q = i % 2 ? r * .26 : r * 1.25, t = a + i * Math.PI / 4;
        ctx.lineTo(p.x + Math.cos(t) * q, p.y + Math.sin(t) * q);
      }
      ctx.fill();
    }
  }

  drawRockets(dt) {
    const { ctx } = this;
    const flying = [];
    for (const r of this.rockets) {
      r.vy += r.g * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.vy >= -25) { this.explode(r.x, r.y, r.burst); continue; }
      flying.push(r);
      // Comet tail: a tapering streak with loose glints falling off it
      ctx.strokeStyle = '#ffc878';
      for (let i = 0; i < 9; i++) {
        const near = 1 - i / 9, a = i * .022, b = a + .022;
        ctx.globalAlpha = near * near * .95;
        ctx.lineWidth = .8 + near * 2.6;
        ctx.beginPath(); ctx.moveTo(r.x - r.vx * a, r.y - r.vy * a); ctx.lineTo(r.x - r.vx * b, r.y - r.vy * b); ctx.stroke();
        ctx.fillStyle = '#fff0c4';
        ctx.fillRect(r.x - r.vx * b + rand(-5, 5) * (1.3 - near), r.y - r.vy * b + rand(-4, 4), 1.6, 1.6);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(glowSprite([255, 226, 170]), r.x - 13, r.y - 13, 26, 26);
    }
    this.rockets = flying;
  }

  drawBursts(dt) {
    const { ctx } = this;
    this.fadeGlow(dt);
    this.bursts = this.bursts.filter((b) => (b.age += dt) < b.life);
    this.glowCtx.globalCompositeOperation = 'lighter';
    this.glowCtx.lineCap = ctx.lineCap = 'butt';
    for (const b of this.bursts) {
      const fade = Math.min(1, (1 - b.age / b.life) * 2.2);
      const heart = b.size * (1 + b.age * .15);               // glowing core of the burst
      ctx.globalAlpha = fade * .9;
      ctx.drawImage(b.core, b.x - heart, b.y - heart, heart * 2, heart * 2);

      // Closed formula for drag and gravity: exact at any frame rate.
      const at = (t) => { const reach = (1 - Math.exp(-DRAG * t)) / DRAG; return { reach, fall: b.g * (t - reach) / DRAG }; };
      const now = at(b.age), before = at(Math.max(0, b.age - (b.streak || dt)));
      const step = Math.min(TRAIL_STEPS - 1, Math.floor(now.reach * DRAG * TRAIL_STEPS));
      for (const group of b.groups) this.drawTips(b, group, before, now, step, fade);
      if (!b.streak) this.glowLeft = 5;
    }
  }

  drawTips(b, { velocity, colors }, p, q, step, fade) {
    const out = b.streak ? this.ctx : this.glowCtx, { core, halo } = colors[step];
    // Every ray gets a wide coloured glow, then a thin hot core. One stroke per
    // ray: the GPU batches simple lines far better than one big path.
    const passes = b.beads ? [[halo, 2.2, .45]] : [[halo, 7, .34], [core, 2.1, 1]];
    for (const [color, width, alpha] of passes) {
      out.strokeStyle = color;
      out.lineWidth = width * b.width * rand(.75, 1.2);       // uneven light reads as sparkle
      out.globalAlpha = fade * alpha;
      for (const [vx, vy] of velocity) {
        out.beginPath();
        out.moveTo(b.x + vx * p.reach, b.y + vy * p.reach + p.fall);
        out.lineTo(b.x + vx * q.reach, b.y + vy * q.reach + q.fall);
        out.stroke();
      }
    }

    const { ctx } = this;
    if (!b.streak) {                                          // burning grains shed beside each ray
      out.fillStyle = core;
      out.globalAlpha = fade * .9;
      for (let i = Math.floor(rand(0, 2)); i < velocity.length; i += 2) {
        const [vx, vy] = velocity[i], s = rand(1, 2.8), t = Math.random(), reach = mix(p.reach, q.reach, t);
        out.fillRect(b.x + vx * reach + rand(-5, 5), b.y + vy * reach + mix(p.fall, q.fall, t) + rand(-3, 7), s, s);
      }
    }
    ctx.globalAlpha = fade;
    if (b.beads) {
      for (const [vx, vy] of velocity) ctx.drawImage(b.beads, b.x + vx * q.reach - 9, b.y + vy * q.reach + q.fall - 9, 18, 18);
    }
    const size = 2.4 * fade + .6;
    ctx.fillStyle = '#fff';
    for (const [vx, vy] of velocity) ctx.fillRect(b.x + vx * q.reach - size / 2, b.y + vy * q.reach + q.fall - size / 2, size, size);
  }

  /** Dims the trail layer in small steps; wipes it once nothing is left. */
  fadeGlow(dt) {
    if (this.glowLeft <= 0) return;
    const g = this.glowCtx;
    this.glowLeft -= dt;
    this.fadeClock += dt;
    if (this.glowLeft <= 0) { g.clearRect(0, 0, this.w, this.h); return; }
    if (this.fadeClock < .1) return;       // bigger, rarer steps avoid grey 8-bit residue
    // Like a long exposure, the opening keeps nearly all its light at first.
    const hold = this.show && this.show.time < EXPOSURE ? 9 : 1.1;
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 1 - Math.exp(-this.fadeClock / hold);
    g.fillStyle = '#000';
    g.fillRect(0, 0, this.w, this.h);
    this.fadeClock = 0;
  }

  drawFlashes(dt) {
    this.flashes = this.flashes.filter((f) => (f.life -= dt * f.decay) > 0);
    for (const f of this.flashes) {
      this.ctx.globalAlpha = f.life * f.alpha;
      this.ctx.drawImage(f.sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
  }

  drawConfetti(dt) {
    const { ctx } = this, drag = Math.exp(-1.25 * dt);
    this.confetti = this.confetti.filter((c) => c.y < this.h + 30);
    ctx.globalAlpha = .92;
    for (const c of this.confetti) {
      c.vx *= drag; c.vy = c.vy * drag + 230 * dt;
      c.flip += c.vf * dt; c.rot += c.vr * dt * .5;
      c.x += (c.vx + Math.sin(c.flip * .5) * 30) * dt; c.y += c.vy * dt;
      const cos = Math.cos(c.rot) * this.dpr, sin = Math.sin(c.rot) * this.dpr, flip = Math.cos(c.flip);
      ctx.setTransform(cos, sin, -sin * flip, cos * flip, c.x * this.dpr, c.y * this.dpr);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
}

/* 5. Audio: one song file, plus effects synthesised with Web Audio -------- */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.playing = false;       // the song should be sounding
    this.resumeAfter = false;   // it was already on before the celebration
    this.onMusicChange = () => {};
    this.lastBoom = 0;
    this.song = $('#newYearSong');
    this.primed = false;
    this.song.addEventListener('ended', () => this.setPlaying(false));
  }

  /** Browsers only allow sound after a user gesture; call this from one. */
  unlock() {
    this.primeSong();
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    if (!this.ctx) {
      const ctx = this.ctx = new Ctor();
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : .8;
      const limiter = ctx.createDynamicsCompressor();
      this.master.connect(limiter).connect(ctx.destination);

      const reverb = ctx.createConvolver();
      reverb.buffer = this.noiseBuffer(3.6, 2.6, 2);
      const wet = ctx.createGain();
      wet.gain.value = .55;
      reverb.connect(wet).connect(this.master);
      this.space = reverb;

      this.noise = this.noiseBuffer(1.6, 0, 1);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  get ready() { return this.ctx?.state === 'running' && !this.muted; }

  noiseBuffer(seconds, decay, channels) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(channels, len, this.ctx.sampleRate);
    for (let c = 0; c < channels; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  setMuted(muted) {
    this.muted = muted;
    this.song.muted = muted;
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : .8, this.ctx.currentTime, .06);
  }

  tone(freq, { at = 0, attack = .01, hold = 0, release = 1, gain = .1, type = 'sine', out = this.master, detune = 0 }) {
    const t = this.ctx.currentTime + at, osc = this.ctx.createOscillator(), env = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq; osc.detune.value = detune;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.setValueAtTime(gain, t + attack + hold);
    env.gain.exponentialRampToValueAtTime(.0001, t + attack + hold + release);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + attack + hold + release + .05);
  }

  /* The song -------------------------------------------------------------- */
  setPlaying(on) {
    this.playing = on;
    this.onMusicChange(on);
  }

  /** Music button: play (looping) or pause where it is. */
  toggleMusic() {
    const waiting = this.playing && this.song.paused;   // autoplay was blocked
    this.unlock();
    if (this.playing && !waiting) {
      this.setPlaying(false);
      this.song.pause();
    } else {
      this.song.loop = true;
      this.startSong();
    }
    return this.playing;
  }

  startSong({ fallback = false } = {}) {
    this.setPlaying(true);
    this.song.muted = this.muted;
    this.song.play().catch((err) => {
      // Blocked: the next click or key starts it. File missing: use the fanfare.
      if (err.name !== 'NotSupportedError') return;
      this.setPlaying(false);
      if (fallback) this.fanfare();
    });
  }

  /** Safari needs a silent play during a gesture before it allows a later one. */
  primeSong() {
    if (this.playing) {                                 // autoplay was blocked: start now
      if (this.song.paused) this.song.play().catch(() => {});
      return;
    }
    if (this.primed) return;
    this.primed = true;
    this.song.muted = true;
    this.song.play().catch(() => {}).then(() => {
      if (!this.playing) { this.song.pause(); this.song.currentTime = 0; }
      this.song.muted = this.muted;
    });
  }

  /** Midnight: the song starts again from the beginning. */
  celebrate() {
    this.resumeAfter = this.playing;
    this.song.loop = this.playing;
    this.song.currentTime = 0;
    this.startSong({ fallback: true });
  }

  /** Afterwards it keeps going only if the music button had started it. */
  endCelebration() {
    if (this.resumeAfter) return;
    this.setPlaying(false);
    this.song.pause();
    this.song.currentTime = 0;
  }

  /* One-shot sounds -------------------------------------------------------- */
  tick(last) { if (this.ready) this.tone(last ? 880 : 440, { release: .5, gain: .16, out: this.space }); }

  boom(pan) {
    if (!this.ready || this.ctx.currentTime - this.lastBoom < .12) return;
    const t = this.lastBoom = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(), low = this.ctx.createBiquadFilter(), env = this.ctx.createGain(), side = this.ctx.createStereoPanner();
    src.buffer = this.noise;
    src.playbackRate.value = rand(.7, 1.1);
    low.type = 'lowpass';
    low.frequency.setValueAtTime(rand(900, 1700), t);
    low.frequency.exponentialRampToValueAtTime(80, t + .9);
    env.gain.setValueAtTime(rand(.2, .42), t);
    env.gain.exponentialRampToValueAtTime(.0001, t + 1.2);
    side.pan.value = clamp(pan * 2 - 1, -1, 1) * .8;
    src.connect(low).connect(env).connect(side);
    side.connect(this.master);
    side.connect(this.space);
    src.start(t);
    src.stop(t + 1.3);
  }

  fanfare() {
    if (!this.ready) return;
    [261.6, 329.6, 392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => {
      for (const detune of [-5, 5]) this.tone(f, { at: .75 + i * .11, attack: .03, hold: 1.4, release: 3, gain: .05, type: 'triangle', out: this.space, detune });
    });
  }
}

/* 6. Countdown ------------------------------------------------------------ */

class Countdown {
  constructor(root, { onTick, onZero }) {
    this.units = Object.fromEntries($$('.unit', root).map((el) => [el.dataset.unit, { digits: $('.digits', el), gauge: $('.gauge i', el), label: $('.unit-label', el) }]));
    this.spoken = $('#countdownSpoken');
    this.onTick = onTick;
    this.onZero = onZero;
    this.finished = false;
    this.run = this.run.bind(this);
    // Timers are throttled in hidden tabs: resync as soon as the page is seen.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.run(); });
  }

  /** Always derived from the real clock, so it can never drift. */
  run() {
    clearTimeout(this.timer);
    const now = Date.now(), left = TARGET.getTime() - now;
    this.render(splitTime(left));
    this.onTick(Math.max(0, left), now);
    if (left <= 0 && !this.finished) {
      this.finished = true;
      this.onZero();
    }
    this.timer = setTimeout(this.run, SECOND - (now % SECOND) + 4);
  }

  render(time) {
    const span = { days: 365, hours: 24, minutes: 60, seconds: 60 };
    for (const [name, value] of Object.entries(time)) {
      const unit = this.units[name];
      this.setDigits(unit.digits, pad(value));
      unit.gauge.style.setProperty('--p', value / span[name]);
      const label = value === 1 ? name.slice(0, -1) : name;
      unit.label.textContent = label[0].toUpperCase() + label.slice(1);
    }
    const spoken = `${time.days} days, ${time.hours} hours and ${time.minutes} minutes until 2027`;
    if (this.spoken.textContent !== spoken) this.spoken.textContent = spoken;
  }

  setDigits(el, text) {
    if (el.children.length !== text.length) {
      el.replaceChildren(...[...text].map(() => Object.assign(document.createElement('div'), { className: 'digit' })));
      el.classList.toggle('is-long', text.length > 2);
    }
    [...text].forEach((char, i) => {
      const cell = el.children[i], old = cell.lastElementChild;
      if (old?.textContent === char) return;
      const next = document.createElement('span');
      next.textContent = char;
      cell.append(next);
      if (!old) return;
      if (REDUCED || document.hidden) { cell.replaceChildren(next); return; }
      const timing = { duration: 480, easing: 'cubic-bezier(.3,.8,.3,1)' };
      next.animate([{ transform: 'translateY(55%)', opacity: 0, filter: 'blur(6px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], timing);
      old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-55%)', opacity: 0, filter: 'blur(6px)' }], timing).onfinish = () => old.remove();
    });
  }
}

/* 7. Orbit & world clocks ------------------------------------------------- */

const ORBIT_KM = 940e6;       // approximate length of Earth's path around the Sun

function updateOrbit(now) {
  const p = clamp((now - YEAR_START) / (TARGET - YEAR_START));
  const path = $('#orbitTravelled');
  path.style.strokeDasharray = `${p} 1`;
  const earth = path.getPointAtLength(p * path.getTotalLength());
  $('#orbitEarth').setAttribute('transform', `translate(${earth.x} ${earth.y})`);
  $('#yearPercent').textContent = `${(Math.floor(p * 1e5) / 1e3).toFixed(3)}%`;
  $('#yearKm').textContent = `${Math.round(p * ORBIT_KM).toLocaleString('en-US')} km`;
}

const CITIES = [
  ['Kiritimati', 'Pacific/Kiritimati'], ['Auckland', 'Pacific/Auckland'], ['Sydney', 'Australia/Sydney'],
  ['Tokyo', 'Asia/Tokyo'], ['Phnom Penh', 'Asia/Phnom_Penh'], ['Dubai', 'Asia/Dubai'],
  ['Paris', 'Europe/Paris'], ['London', 'Europe/London'], ['São Paulo', 'America/Sao_Paulo'],
  ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles'], ['Honolulu', 'Pacific/Honolulu'],
];

/** UTC instant at which a timezone reaches 1 January 2027, 00:00. */
function midnightIn(timeZone) {
  const wall = Date.UTC(2027, 0, 1);
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = Object.fromEntries(fmt.formatToParts(wall).map(({ type, value }) => [type, Number(value)]));
  const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - wall;
  return wall - offset;
}

class WorldClocks {
  constructor(list) {
    this.rows = CITIES.map(([city, timeZone]) => {
      const el = document.createElement('li');
      el.innerHTML = '<span class="city"></span><span class="clock"></span><span class="left"></span>';
      $('.city', el).textContent = city;
      return {
        el, clock: $('.clock', el), left: $('.left', el), midnight: midnightIn(timeZone),
        fmt: new Intl.DateTimeFormat(undefined, { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit' }),
      };
    }).sort((a, b) => a.midnight - b.midnight);
    list.replaceChildren(...this.rows.map((r) => r.el));
  }

  update(now) {
    for (const row of this.rows) {
      const left = row.midnight - now, t = splitTime(left);
      row.clock.textContent = row.fmt.format(now);
      row.el.classList.toggle('arrived', left <= 0);
      row.left.textContent = left <= 0 ? 'Already in 2027' : `${t.days ? `${t.days}d ` : ''}${pad(t.hours)}h ${pad(t.minutes)}m ${pad(t.seconds)}s`;
    }
  }
}

/* 8. Celebration, controls, start-up -------------------------------------- */

const sky = new Sky($('#sky'), $$('.nebula'));
const fx = new Effects($('#fx'));
const audio = new AudioEngine();
const world = new WorldClocks($('#worldList'));
fx.onExplode = (pan) => audio.boom(pan);

const celebration = {
  root: $('#celebration'),
  behind: [$('main'), $('.site-footer'), $('.site-nav')],

  start({ preview = false } = {}) {
    this.returnFocus = document.activeElement;
    $('#celebrationNote').textContent = preview
      ? 'This is a preview. The real one begins at your local midnight.'
      : 'The universe has turned the page. Make it a beautiful one.';
    const stage = $('#celebrationStage');
    stage.replaceChildren($('#celebrationTemplate').content.cloneNode(true));   // fresh nodes restart the CSS animations
    this.root.hidden = false;
    document.body.classList.add('celebrating');
    this.behind.forEach((el) => { el.inert = true; });
    $('#celebrationClose').focus({ preventScroll: true });
    sky.targetSpeed = 9;
    fx.startShow();
    audio.celebrate();
    film.schedule(preview);
  },

  stop() {
    film.stop({ resume: false });
    this.root.hidden = true;
    document.body.classList.remove('celebrating');
    this.behind.forEach((el) => { el.inert = false; });
    this.returnFocus?.focus?.({ preventScroll: true });
    sky.targetSpeed = 1;
    fx.stopShow();
    audio.endCelebration();
  },
};

/* 2026 memories film: tape, photos beside credits, closing card */
const FILM = {
  folder: 'memories/',        // 1.jpg, 2.jpg, 3.jpg … (jpg, jpeg, png or webp, no gaps)
  max: 80,
  startAfter: 5 * SECOND,     // fireworks first, then the film
  tape: 5.2 * SECOND,
  roll: 16 * SECOND,          // credits; longer only if there are many photos
  photo: .45 * SECOND,        // time per photo
  end: 3 * SECOND,
};

const film = {
  root: $('#film'),
  photos: [],
  timers: [],

  /** Finds the numbered photos; a web page cannot list a folder by itself. */
  async load() {
    const probe = (src) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = reject;
      img.src = src;
    });
    for (let n = 1; n <= FILM.max; n++) {
      const found = await Promise.any(['jpg', 'jpeg', 'png', 'webp', 'JPG', 'PNG'].map((ext) => probe(`${FILM.folder}${n}.${ext}`))).catch(() => null);
      if (!found) break;
      this.photos.push(found);
    }
  },

  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); },
  clear() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    clearInterval(this.cutter);
    if (this.rolling) { this.rolling.onfinish = null; this.rolling.cancel(); this.rolling = null; }
  },

  /** Without photos, only the preview shows the film, using coloured cards. */
  schedule(preview) {
    this.clear();
    const available = preview || this.photos.length > 0;
    $('#filmBtn').hidden = !available;
    if (available) this.later(() => this.start(), FILM.startAfter);
  },

  buildPhotos() {
    const figure = (...children) => { const el = document.createElement('figure'); el.append(...children); return el; };
    const image = (src, cls) => Object.assign(new Image(), { src, className: cls, alt: '' });
    const slides = this.photos.length
      ? this.photos.map((src) => figure(image(src, 'fill'), image(src, '')))
      : Array.from({ length: 16 }, (_, i) => {
        const el = figure(`Photo ${i + 1}`);
        el.style.background = `hsl(${i * 67 % 360} 32% 40%)`;
        return el;
      });
    $('#filmPhotos').replaceChildren(...slides);
    return slides;
  },

  start() {
    this.clear();
    this.slides = this.buildPhotos();
    this.root.hidden = false;
    document.body.classList.add('film-on');
    celebration.root.inert = true;
    $('#filmSkip').focus({ preventScroll: true });
    fx.stopShow();
    if (REDUCED) return this.roll();
    this.root.dataset.phase = 'tape';
    this.later(() => this.roll(), FILM.tape);
  },

  roll() {
    this.root.dataset.phase = 'roll';
    const { slides } = this;
    let i = 0;
    slides[0].classList.add('is-on');
    // Every photo is seen at least once; a small set simply repeats.
    const duration = Math.max(FILM.roll, slides.length * FILM.photo);
    this.cutter = setInterval(() => {
      slides[i].classList.remove('is-on');
      i = (i + 1) % slides.length;
      slides[i].classList.add('is-on');
    }, REDUCED ? 4 * SECOND : FILM.photo);
    if (REDUCED) return;                                // credits scroll by hand, Skip closes
    const box = $('#filmCredits'), list = $('.credits-list', box);
    this.rolling = list.animate(
      [{ transform: `translateY(${box.clientHeight}px)` }, { transform: `translateY(${-list.offsetHeight}px)` }],
      { duration, fill: 'both' },
    );
    this.rolling.onfinish = () => {
      clearInterval(this.cutter);
      this.root.dataset.phase = 'end';
      this.later(() => this.stop(), FILM.end);
    };
  },

  /** Back to the celebration, or away from both when that closes too. */
  stop({ resume = true } = {}) {
    this.clear();
    if (this.root.hidden) return;
    this.root.hidden = true;
    delete this.root.dataset.phase;
    document.body.classList.remove('film-on');
    celebration.root.inert = false;
    if (!resume) return;
    $('#celebrationClose').focus({ preventScroll: true });
    fx.startShow();
  },
};

const countdown = new Countdown($('#timer'), {
  onTick(left, now) {
    updateOrbit(now);
    world.update(now);
    const finalTen = left > 0 && left <= 10 * SECOND;
    document.body.classList.toggle('final-ten', finalTen);
    if (finalTen) { 
      audio.tick(left <= SECOND);
      // Before midnight: only single rockets and small, unfinished bursts.
      if (!REDUCED && !document.hidden) fx.launch(pick([rand(.04, .13), rand(.87, .96)]) * fx.w, rand(.15, .5) * fx.h, { type: 'dots', r: .06 });
    }
    if (celebration.root.hidden) sky.targetSpeed = finalTen ? 34 : 1;     // warp into the new year
    sky.dawn = left > 0 ? mix(.95, .35, clamp(left / DAY)) : 1;           // the horizon brightens over the last day
  },
  onZero() {
    $('#targetNote').textContent = 'It is 2027 where you are. Happy New Year!';
    $('#orbitTitle').textContent = 'One lap of the Sun, complete';
    $('#previewBtn').lastChild.textContent = 'Replay the celebration';
    celebration.start();
  },
});

function setButton(btn, { icon, label, pressed }) {
  if (icon) $('i', btn).className = `fa-solid ${icon}`;
  if (label) { btn.title = label; btn.setAttribute('aria-label', label); }
  if (pressed !== undefined) btn.setAttribute('aria-pressed', pressed);
}

function setMuted(muted) {
  audio.setMuted(muted);
  setButton($('#muteBtn'), { icon: muted ? 'fa-volume-xmark' : 'fa-volume-high', label: muted ? 'Unmute sound' : 'Mute sound', pressed: muted });
}

function bindControls() {
  audio.onMusicChange = (on) => setButton($('#musicBtn'), { icon: on ? 'fa-pause' : 'fa-music', label: on ? 'Pause music' : 'Play music', pressed: on });
  $('#musicBtn').addEventListener('click', () => {
    if (audio.toggleMusic() && audio.muted) setMuted(false);
  });
  $('#muteBtn').addEventListener('click', () => setMuted(!audio.muted));
  $('#sceneBtn').addEventListener('click', () => { $('#sceneName').textContent = sky.nextScene(); });

  const full = $('#fullscreenBtn');
  if (!document.fullscreenEnabled) full.hidden = true;      // e.g. Safari on iPhone
  full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
  document.addEventListener('fullscreenchange', () => {
    const on = Boolean(document.fullscreenElement);
    setButton(full, { icon: on ? 'fa-compress' : 'fa-expand', label: on ? 'Exit fullscreen' : 'Enter fullscreen', pressed: on });
  });

  $('#previewBtn').addEventListener('click', () => { audio.unlock(); celebration.start({ preview: !countdown.finished }); });
  $('#celebrationClose').addEventListener('click', () => celebration.stop());
  document.addEventListener('keydown', (e) => { 
    if (e.key !== 'Escape' || celebration.root.hidden) return;
    if (film.root.hidden) celebration.stop(); else film.stop();
  });
  $('#filmBtn').addEventListener('click', () => film.start());
  $('#filmSkip').addEventListener('click', () => film.stop());

  // The first interaction anywhere allows the midnight sound to play later.
  for (const type of ['pointerup', 'keydown']) addEventListener(type, (e) => { if (!e.target.closest?.('#musicBtn')) audio.unlock(); }, { once: true });

  addEventListener('pointermove', (e) => {
    if (REDUCED) return;
    fx.pointer(e.clientX, e.clientY);
    sky.lookAt(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  }, { passive: true });

  const nav = $('.site-nav');
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', scrollY > 30);
    if (REDUCED) sky.draw(0);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Close the mobile menu after choosing a section.
  $$('.site-nav .nav-link').forEach((a) => a.addEventListener('click', () => {
    if ($('#navMenu').classList.contains('show')) window.bootstrap?.Collapse.getOrCreateInstance($('#navMenu')).hide();
  }));

  // Mobile address bars change the height constantly; only big changes matter.
  let timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (innerWidth === sky.w && Math.abs(innerHeight - sky.h) < 120) return;
      sky.resize();
      fx.resize();
      if (REDUCED) sky.draw(0);
    }, 180);
  });
}

/** One loop drives both canvases; resolution drops only if frames stay slow. */
function startLoop() {
  let last = performance.now(), average = 16, settled = 0;
  const frame = (now) => {
    const elapsed = now - last, dt = clamp(elapsed / 1000, 0, .05);
    last = now;
    if (elapsed < 250) average += (elapsed - average) * .03;
    settled += dt;
    if (settled > 3 && average > 24 && sky.quality > .6) {
      sky.quality -= .2;
      sky.setResolution();
      settled = 0;
    }
    if (!REDUCED) { sky.update(dt); sky.draw(dt); }
    fx.frame(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

$('#timezone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' ');
$('#sceneName').textContent = sky.scene.name;
bindControls();
film.load();
countdown.run();
if (REDUCED) sky.draw(0);
startLoop();
