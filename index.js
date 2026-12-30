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

/* 4. Effects: cursor stars and fireworks ------------------------------------ */

const FIREWORK_COLORS = [[255, 203, 125], [255, 160, 80], [176, 124, 255], [255, 122, 200], [120, 180, 255], [255, 240, 214], [130, 240, 214]];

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

/* Colours that real firework salts burn with */
const FLAME = { red: [255, 52, 38], green: [70, 255, 105], blue: [82, 112, 255], gold: [255, 176, 72], violet: [190, 84, 255], silver: [255, 238, 220] };

/* Kinds of shell. streak: seconds of light trailing each star; sparks: how many it sheds; tail: seconds they glow */
const SHELLS = {
  peony: { stars: 230, streak: .2, sparks: 14, tail: .34, life: 2.4, drag: 2, fall: .32, head: 13, core: true },
  chrysanthemum: { stars: 210, streak: .62, sparks: 60, tail: .95, life: 2.8, drag: 1.7, fall: .3, head: 10 },
  willow: { stars: 170, streak: 1.25, sparks: 90, tail: 2.1, life: 4.4, drag: 1.6, fall: .42, head: 7, flame: 'gold' },
  palm: { stars: 28, streak: .85, sparks: 170, tail: 1.5, life: 3.1, drag: 1.6, fall: .42, head: 15, flame: 'gold', thick: 1.9 },
  crackle: { stars: 190, streak: .3, sparks: 40, tail: .6, life: 3, drag: 1.9, fall: .3, head: 11, glitter: true },
  ring: { stars: 90, streak: .26, sparks: 24, tail: .5, life: 2.3, drag: 1.9, fall: .3, head: 12, flat: true },
};

/* The first shells at midnight. x, y: 0..1 of the screen; r: size relative to the screen */
const OPENING = [
  { at: .1, x: .46, y: .36, type: 'willow', r: .3 },
  { at: .45, x: .17, y: .3, type: 'chrysanthemum', r: .19, flame: 'red' },
  { at: .8, x: .82, y: .26, type: 'peony', r: .19, flame: 'blue' },
  { at: 1.15, x: .31, y: .62, type: 'crackle', r: .13, flame: 'silver' },
  { at: 1.4, x: .7, y: .58, type: 'chrysanthemum', r: .17, flame: 'gold' },
  { at: 1.8, x: .09, y: .58, type: 'peony', r: .14, flame: 'green' },
  { at: 2.1, x: .92, y: .55, type: 'palm', r: .17 },
  { at: 2.5, x: .55, y: .2, type: 'peony', r: .16, flame: 'violet' },
];
const EXPOSURE = 3.4;         // seconds the opening's light builds up before it fades

const PHONE = innerWidth < 768;
const TRAIL_STEPS = PHONE ? 8 : 13, MAX_BURSTS = PHONE ? 11 : 16;
const DRAG = 1.35;
const STREAK_STEPS = 16;      // pieces in each streak of light

/**
 * Draws shells with WebGL. Every star and spark is computed in the vertex shader
 * from the shell's age, so thousands of them cost almost no JavaScript time.
 */
class ShellRenderer {
  constructor(gl) {
    this.gl = gl;
    this.list = [];
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const names = ['screen', 'origin', 'wind', 'dpr', 'age', 'life', 'drag', 'fall', 'radius', 'tail', 'sparks', 'head', 'glitter', 'thick', 'streak', 'flame', 'flameLater'];
    const link = (vertex, fragment) => {
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      return { program, at: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) };
    };
    const common = `#version 300 es
      precision highp float;
      layout(location = 0) in vec4 star;            // velocity x, y, z and a random seed
      uniform vec2 screen, origin, wind;
      uniform float dpr, age, life, drag, fall, radius, tail, sparks, head, glitter, thick, streak;
      uniform vec3 flame, flameLater;
      float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
      float lifespan() { return life * (.72 + .38 * hash(star.w + .13)); }
      vec3 travel(float t) {                        // air drag plus gravity
        float reach = (1. - exp(-drag * t)) / drag;
        vec3 p = star.xyz * reach;
        p.y += fall * (t - reach) / drag;
        p.xy += wind * t;
        return p;
      }
      float nearness(vec3 p) { return 1. + .2 * clamp(p.z / radius, -1., 1.); }
      vec3 burning(float t, float span) {           // white-hot at first, then the salt's colour
        return mix(mix(flame, flameLater, smoothstep(.4, .6, t / span)), vec3(1., .93, .8), exp(-t * 5.) * .85);
      }`;

    // The streak of light behind each star: a soft ribbon along its true path
    this.streaks = link(`${common}
      out vec3 color;
      out float side;
      void main() {
        float span = lifespan(), back = float(gl_VertexID / 2) / ${STREAK_STEPS - 1}.;
        side = gl_VertexID % 2 == 0 ? -1. : 1.;
        float t = clamp(age - back * streak, 0., span);
        vec3 p = travel(t);
        float depth = nearness(p);
        vec2 along = travel(t + .012).xy - travel(max(0., t - .012)).xy;
        vec2 across = vec2(-along.y, along.x) / max(length(along), .0001);
        float left = 1. - back, alive = (1. - smoothstep(.6, 1., t / span)) * (1. - smoothstep(span, span + streak, age));
        color = mix(vec3(1., .4, .12), burning(t, span), left) * pow(left, 1.5) * alive * mix(.6, 1.1, depth - .4) * 1.15;
        vec2 at = origin + p.xy * depth + across * side * (1. + 1.5 * left) * thick * depth;
        gl_Position = vec4(at.x / screen.x * 2. - 1., 1. - at.y / screen.y * 2., 0., 1.);
      }`, `#version 300 es
      precision highp float;
      in vec3 color;
      in float side;
      out vec4 pixel;
      void main() {
        vec3 light = color * exp(-side * side * 3.5);
        pixel = vec4(light, min(1., max(light.r, max(light.g, light.b))));
      }`);

    // The burning stars and the sparks they shed
    this.points = link(`${common}
      out vec3 color;
      out float hot;
      void main() {
        float seed = star.w, n = float(gl_VertexID), span = lifespan();
        gl_Position = vec4(2., 2., 0., 1.);
        gl_PointSize = 0.;
        color = vec3(0.);
        hot = 0.;
        vec3 p;
        float size;
        if (gl_VertexID == 0) {                     // the burning star itself
          if (age > span) return;
          float t = age / span, fade = 1. - smoothstep(.62, 1., t);
          float flicker = .85 + .15 * sin(age * (28. + 40. * hash(seed + .7)) + seed * 99.);
          if (glitter > .5 && t > .45) { flicker = pow(max(0., sin(age * (18. + 16. * hash(seed + .4)) + seed * 80.)), 6.) * 2.8; fade = 1. - smoothstep(.85, 1., t); }
          p = travel(age);
          color = burning(age, span) * fade * flicker * 1.7;
          hot = fade * min(flicker, 1.);
          size = head * (.55 + .45 * fade);
        } else {                                    // a spark it shed on the way, now falling and cooling
          float a = hash(seed + n * .0137), b = hash(seed * 1.7 + n * .0291), c = hash(seed * 2.3 + n * .0173);
          float shed = -log(1. - (n - a) / sparks * (1. - exp(-drag * span))) / drag;
          float old = age - shed, burn = tail * (.3 + 1.4 * b * b);
          if (old < 0. || old > burn || shed > span) return;
          float left = 1. - old / burn;
          p = travel(shed);
          p.xy += wind * old + star.xy * exp(-drag * shed) * .07 * old;
          p.xy += vec2(a - .5, c - .5) * radius * .11 * old;
          p.y += fall * .3 * old * old;
          float flicker = .7 + .4 * sin(age * (14. + 22. * a) + b * 60.);
          vec3 fresh = mix(flame, vec3(1., .9, .72), exp(-shed * 5.) * .8);
          color = mix(vec3(1., .42, .12), fresh, left * left) * left * flicker * (.45 + .55 * c) * 1.5;
          size = 2.4 + 2.2 * c * left;
        }
        float depth = nearness(p);
        color *= mix(.65, 1.1, depth - .4);
        vec2 at = (origin + p.xy * depth) / screen * 2. - 1.;
        gl_Position = vec4(at.x, -at.y, 0., 1.);
        gl_PointSize = size * depth * dpr;
      }`, `#version 300 es
      precision highp float;
      in vec3 color;
      in float hot;
      out vec4 pixel;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        if (d > 1.) discard;
        vec3 light = color * (exp(-d * d * 5.) - .0067) + vec3(1., .96, .9) * hot * smoothstep(.3, 0., d);
        pixel = vec4(light, min(1., max(light.r, max(light.g, light.b))));
      }`);
  }

  add(x, y, radius, kind, flame, flameLater) {
    const { gl } = this, few = PHONE ? .65 : 1, speed = radius * kind.drag;
    const count = Math.round(kind.stars * few * clamp(radius / 170, .5, 1.25)), stars = [];
    const tilt = rand(.25, 1.2), turn = rand(0, TAU), squash = rand(.93, 1.05);
    for (let i = 0; i < count; i++) {
      let dx, dy, dz;
      if (kind.flat) {                                  // a hoop seen at an angle
        const a = i / count * TAU, u = Math.cos(a), v = Math.sin(a) * Math.cos(tilt);
        dx = u * Math.cos(turn) - v * Math.sin(turn); dy = u * Math.sin(turn) + v * Math.cos(turn); dz = Math.sin(a) * Math.sin(tilt);
      } else {                                          // evenly over a ball, never perfectly
        dz = 1 - 2 * (i + Math.random()) / count;
        const a = i * 2.39996 + rand(-.25, .25), flat = Math.sqrt(1 - dz * dz);
        dx = Math.cos(a) * flat; dy = Math.sin(a) * flat;
      }
      const v = speed * (kind.core && i % 4 === 0 ? rand(.36, .46) : rand(.88, 1.05));
      stars.push(dx * v, dy * v * squash, dz * v, Math.random());
    }
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stars), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    this.list.push({ x, y, radius, kind, flame, flameLater, vao, buffer, count, age: 0, sparks: Math.round(kind.sparks * few), wind: [rand(4, 16), rand(-8, 4)] });
    if (this.list.length > MAX_BURSTS) this.drop(this.list.shift());
  }

  drop({ vao, buffer }) { this.gl.deleteVertexArray(vao); this.gl.deleteBuffer(buffer); }

  clear() { this.list.forEach((s) => this.drop(s)); this.list = []; }

  draw(dt, w, h, dpr) {
    const { gl } = this;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.list = this.list.filter((s) => {
      s.age += dt;
      if (s.age < s.kind.life * 1.1 + Math.max(s.kind.tail * 1.7, s.kind.streak)) return true;
      this.drop(s);
      return false;
    });
    if (!this.list.length) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);                       // light adds up
    for (const layer of [this.streaks, this.points]) {
      const { at } = layer;
      gl.useProgram(layer.program);
      gl.uniform2f(at.screen, w, h);
      gl.uniform1f(at.dpr, dpr);
      for (const s of this.list) {
        const { kind } = s;
        gl.uniform2f(at.origin, s.x, s.y);
        gl.uniform2f(at.wind, ...s.wind);
        gl.uniform1f(at.age, s.age);
        gl.uniform1f(at.fall, kind.fall * s.radius);
        gl.uniform1f(at.radius, s.radius);
        gl.uniform1f(at.sparks, s.sparks);
        gl.uniform1f(at.glitter, kind.glitter ? 1 : 0);
        gl.uniform1f(at.thick, kind.thick ?? 1);
        for (const name of ['life', 'drag', 'tail', 'head', 'streak']) gl.uniform1f(at[name], kind[name]);
        gl.uniform3f(at.flame, ...s.flame.map((c) => c / 255));
        gl.uniform3f(at.flameLater, ...s.flameLater.map((c) => c / 255));
        gl.bindVertexArray(s.vao);
        if (layer === this.streaks) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STREAK_STEPS * 2, s.count);
        else gl.drawArraysInstanced(gl.POINTS, 0, s.sparks, s.count);
      }
    }
    gl.bindVertexArray(null);
  }
}

class Effects {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Firework rays live on their own layer: only the moving tips are drawn and
    // the light they leave behind fades, instead of redrawing every ray.
    this.glow = canvas.cloneNode();
    this.glow.id = 'fxGlow';
    canvas.after(this.glow);          // above the smoke, so burst centres stay white-hot
    this.shells = null;
    this.quality = 1;            // lowered by the main loop if frames stay slow
    const gl = this.glow.getContext('webgl2', { antialias: false });
    if (gl) try { this.shells = new ShellRenderer(gl); } catch (err) { console.warn('Simple fireworks:', err); }
    if (gl && !this.shells) {                           // a canvas keeps its first context type
      const plain = canvas.cloneNode();
      plain.id = 'fxGlow';
      this.glow.replaceWith(plain);
      this.glow = plain;
    }
    this.glowCtx = this.shells ? null : this.glow.getContext('2d');   // simpler drawing without WebGL
    this.glowLeft = 0;           // seconds until the layer is completely dark
    this.fadeClock = 0;
    this.trail = [];
    this.rockets = [];
    this.bursts = [];
    this.flashes = [];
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
    this.setSharpness();
  }

  setSharpness() {
    this.sharp = this.shells ? this.dpr * this.quality : 1;
    this.glow.width = this.w * this.sharp;
    this.glow.height = this.h * this.sharp;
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

  explode(x, y, { type = pick(['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'crackle', 'ring']), r = mix(.07, .26, Math.random()), scale = 1, flame } = {}) {
    const kind = SHELLS[type], names = Object.keys(FLAME);
    const color = FLAME[flame ?? kind.flame ?? pick(names)];
    if (this.shells) {
      const size = r * scale * this.unit * 1.3;
      this.shells.add(x, y, size, kind, color, kind.flame || Math.random() < .6 ? color : FLAME[pick(names)]);
      this.flash(x, y, size, color);
      this.onExplode(x / this.w, r * scale);
      return;
    }
    // Without WebGL: flat bursts drawn with lines
    type = { peony: 'dots', chrysanthemum: 'star', willow: 'willow', palm: 'grand', crackle: 'star', ring: 'ring' }[type];
    const palette = pick(TRAIL_PALETTES);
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
    this.onExplode(x / this.w, r * scale);
  }

  /** The break: a white flash that lights the sky, then thin smoke drifting off. */
  flash(x, y, radius, color) {
    const blaze = { x, y, vx: 0, vy: 0, grow: 0 }, white = glowSprite([255, 236, 208]);
    this.flashes.push({ ...blaze, life: 1, decay: 5, alpha: .95, r: radius * .5, sprite: white });
    this.flashes.push({ ...blaze, life: 1, decay: 1.5, alpha: .2, r: radius * 2.6, sprite: glowSprite(color) });
    const warm = color[0] > color[2];
    for (let i = 0; i < 3; i++) {
      this.flashes.push({
        x: x + rand(-.4, .4) * radius, y: y + rand(-.35, .35) * radius, vx: rand(6, 20), vy: rand(-8, 6), grow: radius * .07,
        life: 1, decay: rand(.2, .32), alpha: .13, r: radius * rand(.45, .75), sprite: smokeSprite(warm ? [150, 112, 92] : [104, 106, 140]),
      });
    }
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

  /* Show control ---------------------------------------------------------- */
  startShow() {
    this.stopShow();
    if (REDUCED) return;
    this.bursts.length = 0;
    this.shells?.clear();
    this.glowCtx?.clearRect(0, 0, this.w, this.h);
    this.show = { time: 0, nextRocket: .5, opening: [...OPENING] };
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

    // First the full picture, then steady fireworks that calm down after a while
    while (s.opening[0]?.at <= s.time) {
      const b = s.opening.shift();
      this.explode(b.x * this.w, b.y * this.h, b);
    }
    if (s.nextRocket <= 0) {
      this.launch();
      if (s.time < 28 && Math.random() < .25) this.launch();      // sometimes a pair
      s.nextRocket = s.time < 28 ? rand(.35, .85) : rand(.9, 2);
    }
  }

  /* Frame ----------------------------------------------------------------- */
  frame(dt) {
    if (this.show) this.runShow(dt);
    const busy = this.trail.length || this.rockets.length || this.bursts.length || this.shells?.list.length || this.glowLeft > 0 || this.flashes.length;
    if (!busy && !this.dirty) return;                 // nothing on screen: no work
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this.dirty = Boolean(busy);

    ctx.globalCompositeOperation = 'lighter';
    this.drawFlashes(dt);
    this.drawRockets(dt);
    if (this.shells) this.shells.draw(dt, this.w, this.h, this.sharp); else this.drawBursts(dt);
    this.drawTrail(dt);
    ctx.globalCompositeOperation = 'source-over';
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
      // A small ember climbing on a tapering streak, dropping a few sparks
      const back = (t) => [r.x - r.vx * t, r.y - r.vy * t + (r.g * t * t) / 2];
      ctx.strokeStyle = '#ffb868';
      ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const near = 1 - i / 12;
        ctx.globalAlpha = near * near * .8;
        ctx.lineWidth = .5 + near * 1.7;
        ctx.beginPath(); ctx.moveTo(...back(i * .022)); ctx.lineTo(...back((i + 1) * .022)); ctx.stroke();
      }
      r.sparks = (r.sparks ?? []).filter((p) => (p.life -= dt * 2) > 0);
      if (r.sparks.length < 26) r.sparks.push({ x: r.x, y: r.y, vx: rand(-14, 14), vy: rand(0, 50), life: rand(.5, 1) });
      ctx.fillStyle = '#ffc27a';
      for (const p of r.sparks) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = p.life * .8;
        ctx.fillRect(p.x, p.y, 1.4, 1.4);
      }
      ctx.globalAlpha = .9;
      ctx.drawImage(glowSprite([255, 214, 150]), r.x - 8, r.y - 8, 16, 16);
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
      f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.grow * dt;
      this.ctx.globalAlpha = f.life * f.alpha;
      this.ctx.drawImage(f.sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
  }
}

/* 5. Audio: the song, real fireworks, and synthesised effects ----------- */

const SONG_FADE = 1.5;       // seconds of fade-out at the end of the song
const FIREWORKS_GAIN = .6;   // loudness of the bangs next to the song
// Seconds in fireworks.m4a where one clean bang stands alone
const BANGS = [24.32, 27.51, 29.37, 30.06, 33.09, 36.48, 42.2, 44.38, 48.84, 55.67, 58.4];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.playing = false;       // the song should be sounding
    this.resumeAfter = false;   // it was already on before the celebration
    this.onMusicChange = () => {};
    this.lastBoom = 0;
    this.song = $('#newYearSong');
    this.bangs = [];
    // Opened as a file, the page may not read the recording: bangs are then synthesised.
    this.recording = fetch('fireworks.m4a').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    this.primed = false;
    this.song.addEventListener('play', () => {
      clearInterval(this.songClock);
      this.songClock = setInterval(() => this.fadeSong(), 40);
    });
    this.song.addEventListener('pause', () => clearInterval(this.songClock));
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
      // Only catches the loudest peaks, so small and big bangs keep their difference.
      const limiter = this.limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 4;
      limiter.attack.value = .002;
      this.master.connect(limiter).connect(ctx.destination);

      const reverb = ctx.createConvolver();
      reverb.buffer = this.noiseBuffer(3.6, 2.6, 2);
      const wet = ctx.createGain();
      wet.gain.value = .55;
      reverb.connect(wet).connect(this.master);
      this.space = reverb;

      this.noise = this.noiseBuffer(1.6, 0, 1);
      this.loadBangs();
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

  fadeSong() {
    const left = this.song.duration - this.song.currentTime;
    this.song.volume = clamp((left || SONG_FADE) / SONG_FADE);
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
    this.fadeSong();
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

  /* Real fireworks: single bangs cut from a recording ---------------------- */
  async loadBangs() {
    try {
      const data = await this.recording;
      if (!data) return;
      const buffer = await this.ctx.decodeAudioData(data), wave = buffer.getChannelData(0), rate = buffer.sampleRate;
      this.bangs = BANGS.map((at) => {
        // Find the exact start: decoders differ by a few hundredths of a second.
        const from = Math.floor((at - .06) * rate), to = Math.floor((at + .12) * rate);
        let peak = 0, start = from;
        for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(wave[i]));
        while (start < to && Math.abs(wave[start]) < peak * .4) start++;
        return { buffer, at: start / rate - .004, level: 1 / peak };
      });
    } catch { /* keep the synthesised bangs */ }
  }

  /* One-shot sounds -------------------------------------------------------- */
  tick(last) { if (this.ready) this.tone(last ? 880 : 440, { release: .5, gain: .16, out: this.space }); }

  /** One bang per explosion. `size` is the burst's radius: bigger is deeper and louder. */
  boom(pan, size = .15) {
    if (!this.ready || this.ctx.currentTime - this.lastBoom < .03) return;
    const t = this.lastBoom = this.ctx.currentTime, big = clamp((size - .06) / .2);
    const src = this.ctx.createBufferSource(), low = this.ctx.createBiquadFilter(), env = this.ctx.createGain(), side = this.ctx.createStereoPanner();
    const loud = .22 * 6 ** big;                        // smallest .22, biggest 1.3
    const bang = this.bangs.length ? pick(this.bangs) : null, length = bang ? .75 : 1.2;
    low.type = 'lowpass';
    if (bang) {
      src.buffer = bang.buffer;
      src.playbackRate.value = mix(1.35, .66, big) * rand(.96, 1.04);
      low.frequency.value = mix(5000, 10000, big);
      env.gain.setValueAtTime(bang.level * FIREWORKS_GAIN * loud, t);
      env.gain.setTargetAtTime(0, t + .1, mix(.06, .2, big));    // big ones rumble longer
    } else {
      src.buffer = this.noise;
      src.playbackRate.value = rand(.7, 1.1);
      low.frequency.setValueAtTime(rand(900, 1700), t);
      low.frequency.exponentialRampToValueAtTime(80, t + .9);
      env.gain.setValueAtTime(.45 * loud, t);
      env.gain.exponentialRampToValueAtTime(.0001, t + length);
    }
    side.pan.value = clamp(pan * 2 - 1, -1, 1) * .8;
    src.connect(low).connect(env).connect(side);
    side.connect(this.master);
    side.connect(this.space);
    src.start(t, bang ? bang.at : 0);
    src.stop(t + length + .1);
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
fx.onExplode = (pan, size) => audio.boom(pan, size);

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

/* 2026 memories film: day counter, year, title cards, photos with credits */
const FILM = {
  folder: 'memories/',        // 1.jpg, 2.jpg, 3.jpg … (jpg, jpeg, png or webp, no gaps)
  max: 80,
  startAfter: 5 * SECOND,     // fireworks first, then the film
  days: 6.3 * SECOND,         // 1 JAN to 31 DEC
  year: 2 * SECOND,           // big 2026
  roll: 16 * SECOND,          // credits; longer only if there are many photos
  photo: .45 * SECOND,        // time per photo
  words: [                    // title cards: text, light background?, time
    ['GOODBYE', false, .5 * SECOND], ['GOODBYE\n2026', true, SECOND],
    ['WELCOME', false, .5 * SECOND], ['WELCOME\n2027', true, .7 * SECOND],
  ],
};

const film = {
  root: $('#film'),
  photos: [],
  timers: [],

  /** Finds the numbered photos; a web page cannot list a folder by itself. */
  async load() {
    // Fetch the film's font now, so the first frame already has it.
    for (const f of ['800 1em Archivo', '900 1em Archivo']) document.fonts?.load(f).catch(() => {});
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
    cancelAnimationFrame(this.raf);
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
      ? this.photos.map((src) => {
        const shot = image(src, 'shot');
        // Fill the screen when the shapes match; otherwise show the whole photo.
        shot.onload = () => shot.classList.toggle('is-whole', (shot.naturalWidth > shot.naturalHeight) !== (innerWidth > innerHeight));
        return figure(image(src, 'fill'), shot);
      })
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
    this.runDays();
    let at = FILM.days;
    this.later(() => { this.root.dataset.phase = 'year'; }, at);
    at += FILM.year;
    for (const [text, light, time] of FILM.words) {
      this.later(() => {
        this.root.dataset.phase = 'words';
        $('#filmWords').textContent = text;
        $('.film-words').classList.toggle('is-light', light);
      }, at);
      at += time;
    }
    this.later(() => this.roll(), at);
  },

  /** Slot-machine text: the old value rolls up and out as the new one arrives. */
  setSlot(el, text, ms) {
    if (el.dataset.value === text) return;
    const first = !el.dataset.value, old = Object.assign(document.createElement('span'), { className: 'old', textContent: el.dataset.value });
    const now = Object.assign(document.createElement('span'), { textContent: text });
    el.dataset.value = text;
    el.replaceChildren(now);
    if (first || !ms) return;
    el.append(old);
    now.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: ms, easing: 'ease-out' });
    old.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
  },

  runDays() {
    this.root.dataset.phase = 'days';
    const canvas = $('#filmRuler'), ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const name = (date) => date.toLocaleDateString('en', { month: 'short' }).toUpperCase();
    const days = Array.from({ length: 365 }, (_, i) => new Date(2026, 0, i + 1));
    const last = days.length - 1, pitch = Math.max(8, w / 52), bar = pitch * .55, mid = h * .46;
    const day = $('#filmDay'), month = $('#filmMonth');
    delete day.dataset.value;
    delete month.dataset.value;

    const began = performance.now();
    let before = 0;
    const draw = (now) => {
      // Slow start, a rush through the year, and a slow arrival on 31 DEC
      const x = clamp((now - began) / (FILM.days * .88)), at = last * x ** 3 * (x * (6 * x - 15) + 10);
      const date = days[Math.round(at)];
      this.setSlot(day, String(date.getDate()), at - before < .25 ? 150 : 0);
      this.setSlot(month, name(date), 170);
      before = at;

      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.font = `700 ${clamp(w / 75, 11, 18)}px Archivo, sans-serif`;
      const reach = Math.ceil(w / 2 / pitch) + 1;
      for (let i = Math.max(0, Math.floor(at) - reach); i <= Math.min(last, at + reach); i++) {
        const off = i - at, px = w / 2 + off * pitch, starts = days[i].getDate() === 1;
        const bulge = Math.exp(-((off / 5) ** 2)), tall = h * (.24 + .3 * bulge + (starts ? .14 * (1 - bulge) : 0));
        const passed = off <= .5;
        ctx.globalAlpha = clamp((1 - Math.abs(px - w / 2) / (w / 2)) * 3);
        ctx.fillStyle = !passed ? '#2b2d31' : off > -7 ? `color-mix(in srgb, #f0b53a ${Math.round(100 + off * 14)}%, #f6f1e7)` : '#f6f1e7';
        ctx.fillRect(px - bar / 2, mid - tall / 2, bar, tall);
        if (starts) ctx.fillText(name(days[i]), px, h * .9);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f0b53a';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 8, h * .05);
      ctx.lineTo(w / 2 + 8, h * .05);
      ctx.lineTo(w / 2, h * .05 + 10);
      ctx.fill();
      if (this.root.dataset.phase === 'days') this.raf = requestAnimationFrame(draw);
    };
    draw(began);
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
      this.root.dataset.phase = 'out';
      this.later(() => this.stop(), .8 * SECOND);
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
      if (!REDUCED && !document.hidden) fx.launch(pick([rand(.04, .13), rand(.87, .96)]) * fx.w, rand(.15, .5) * fx.h, { type: 'peony', r: .06, flame: 'gold' });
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
  let last = performance.now(), average = 16, settled = 0, skyTime = 0, frames = 0;
  const frame = (now) => {
    const elapsed = now - last, dt = clamp(elapsed / 1000, 0, .05);
    last = now;
    if (elapsed < 250) average += (elapsed - average) * .03;
    settled += dt;
    const party = !celebration.root.hidden;
    if (party && settled > 2 && average > 20 && fx.shells && fx.quality > .6) {
      fx.quality -= .2;
      fx.setSharpness();
      settled = 0;
    }
    if (settled > 3 && average > 24 && sky.quality > .6) {
      sky.quality -= .2;
      sky.setResolution();
      settled = 0;
    }
    // Behind the fireworks the sky is nearly black: a few updates a second are enough.
    skyTime += dt;
    if (!REDUCED && film.root.hidden && (!party || ++frames % 6 === 0)) { sky.update(skyTime); sky.draw(skyTime); skyTime = 0; }
    else if (!film.root.hidden) skyTime = 0;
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
