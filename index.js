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
  { name: 'Phnom Penh midnight', night: true, accent: '#8fb0ff', accent2: '#ffcb7d', rim: [130, 160, 235], planets: [] },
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

/** The air of a clear night: deep blue, the Milky Way, thin clouds and haze above the city. */
function computeNight(w, h) {
  const img = new ImageData(w, h), fbm = createNoise(5), tall = w < h;
  const stops = [[0, 3, 6, 19], [.35, 7, 14, 36], [.62, 14, 24, 44], [.8, 18, 27, 42], [1, 18, 27, 40]];
  for (let y = 0, i = 0; y < h; y++) {
    const v = y / h, n = Math.max(1, stops.findIndex((s) => s[0] >= v)), a = stops[n - 1], b = stops[n], t = (v - a[0]) / (b[0] - a[0]);
    for (let x = 0; x < w; x++, i += 4) {
      const u = x / h, px = x / w - .5;
      // Milky Way: a slanting band of star clouds with a dark rift through it
      const bend = fbm(u * 2 + 3, v * 2 + 8, 4) - .5;
      const along = tall ? px * .5 + v : px * .9 + v * .75, across = (tall ? px * .9 - (v - .42) * .5 : px * .62 - (v - .42) * .8) + bend * .12;
      const core = clamp(1.15 - Math.abs(along - .62) * 1.5), clear = clamp((.86 - v) * 3);
      const dense = fbm(u * 5 + 20, v * 5 + 3, 6), rift = clamp((fbm(u * 4 + 50, v * 4 + 9, 6) - .43) * 5) * Math.exp(-((across / .06) ** 2));
      const milk = (Math.exp(-((across / .17) ** 2)) * .4 + Math.exp(-((across / .075) ** 2)) * .75) * clamp((dense - .22) * 2.1) * (1 - rift * .8) * core * clear * .75;
      // Thin clouds, mostly low
      const cloud = clamp((fbm(u * 1.7 + 70, v * 6.5 + bend * 1.5, 6) - .5) * 3.4) * clamp((v - .3) * 2) * .55;
      const grain = (Math.random() - .5) * 3;
      img.data[i] = mix(mix(a[1], b[1], t) + milk * mix(84, 112, core), 44, cloud * .5) + grain;
      img.data[i + 1] = mix(mix(a[2], b[2], t) + milk * mix(88, 96, core), 54, cloud * .5) + grain;
      img.data[i + 2] = mix(mix(a[3], b[3], t) + milk * mix(118, 100, core), 88, cloud * .5) + grain;
      img.data[i + 3] = 255;
    }
  }
  return img;
}

/** The moon: grey seas, bright craters, and a soft edge between its day and night. */
function computeMoon(R) {
  const img = new ImageData(R * 2, R * 2), fbm = createNoise(31), rnd = seededRandom(8);
  const craters = Array.from({ length: 26 }, () => ({ x: rnd() * 1.8 - .9, y: rnd() * 1.8 - .9, r: .03 + rnd() ** 3 * .13 }));
  for (let py = 0, i = 0; py < R * 2; py++) for (let px = 0; px < R * 2; px++, i += 4) {
    const x = (px + .5) / R - 1, y = (py + .5) / R - 1, r = Math.hypot(x, y);
    if (r >= 1) continue;
    const z = Math.sqrt(1 - r * r), sea = clamp((fbm(x * 1.5 + 4, y * 1.5 + 9, 5) - .47) * 5);
    let tone = 1 - sea * .36 + (fbm(x * 9 + 3, y * 9, 4) - .5) * .28;
    for (const c of craters) { const d = Math.hypot(x - c.x, y - c.y) / c.r; if (d < 1.25) tone += d < .8 ? -.07 : .1 * (1.25 - d) * 2.2; }
    const lit = clamp((x * -.74 + y * .1 + z * .5 + .1) * 2.6) ** .8;        // the sun is on its left
    img.data[i] = 252 * tone; img.data[i + 1] = 246 * tone; img.data[i + 2] = 228 * tone;
    img.data[i + 3] = 255 * Math.max(lit, .035) * clamp((1 - r) * R);
  }
  return img;
}

/**
 * Runs the per-pixel functions in a worker, so painting never blocks a frame.
 * Falls back to the main thread where workers are unavailable.
 */
const painter = {
  tasks: { computeNebula, computeSphere, computeNight, computeMoon },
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
        ${seededRandom} ${createNoise} ${computeNebula} ${computeSphere} ${computeNight} ${computeMoon}
        const tasks = { computeNebula, computeSphere, computeNight, computeMoon };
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

/** Midnight sky: painted once and then left alone, so it costs nothing while fireworks fly. */
const midnight = {
  canvas: $('#midnight'),
  sparkle: [],                                          // brightest stars, they twinkle in Sky.draw

  async paint(w, h) {
    const job = this.job = (this.job ?? 0) + 1, dpr = Math.min(devicePixelRatio || 1, 1.5), small = Math.min(1, 900 / Math.max(w, h));
    const R = Math.round(clamp(Math.min(w, h) * .05, 21, 46) * dpr);
    const picture = new Image();
    picture.src = 'phnom-penh-night.jpg';
    const [air, face, photo] = await Promise.all([painter.run('computeNight', Math.round(w * small), Math.round(h * small)), painter.run('computeMoon', R), picture.decode().then(() => picture, () => null)]);
    if (job !== this.job) return;
    const c = makeCanvas(w * dpr, h * dpr), ctx = c.getContext('2d'), rnd = seededRandom(77), portrait = h > w;
    const from = (img) => { const s = makeCanvas(img.width, img.height); s.getContext('2d').putImageData(img, 0, 0); return s; };
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(from(air), 0, 0, c.width, c.height);
    ctx.scale(dpr, dpr);
    const moon = { x: w * (portrait ? .8 : .88), y: h * (portrait ? .115 : .19), r: R / dpr };

    // Stars: very many faint ones, very few bright ones, fewer in the haze and beside the moon
    const colors = [[255, 255, 255], [214, 226, 255], [176, 202, 255], [255, 244, 224], [255, 214, 170]];
    this.sparkle = [];
    ctx.globalCompositeOperation = 'lighter';
    for (let i = Math.round(clamp(w * h / 330, 900, 5200)); i > 0; i--) {
      const x = rnd() * w, y = rnd() * h * .88, power = rnd() ** 9, near = Math.hypot(x - moon.x, y - moon.y);
      if (near < moon.r * 1.6) continue;
      const seen = clamp((.74 - y / h) * 2.6) * clamp(near / (moon.r * 7) + .15), color = colors[Math.floor(rnd() * colors.length)];
      const r = .3 + power * .85;
      ctx.globalAlpha = seen * (.2 + rnd() * .4 + power * .7);
      ctx.fillStyle = rgba(color);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      if (power > .3) {
        ctx.globalAlpha = seen * power * .4;
        ctx.drawImage(glowSprite(color), x - r * 6, y - r * 6, r * 12, r * 12);
        if (this.sparkle.length < 70 && y < h * .54) this.sparkle.push({ x, y, r, sprite: glowSprite(color), seen, phase: rnd() * TAU, rate: 1.5 + rnd() * 3 });
      }
    }

    // Moonlight in the air, then the moon
    for (const [size, alpha] of [[15, .13], [6, .2], [2.4, .42]]) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(glowSprite([188, 206, 255]), moon.x - moon.r * size, moon.y - moon.r * size, moon.r * size * 2, moon.r * size * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(from(face), moon.x - moon.r, moon.y - moon.r, moon.r * 2, moon.r * 2);

    if (photo) this.city(ctx, w, h, photo);

    this.canvas.width = c.width; this.canvas.height = c.height;
    this.canvas.getContext('2d').drawImage(c, 0, 0);
    this.canvas.classList.add('is-ready');
  },

  /** A real photo of Phnom Penh across the river. Its dark sky melts into the painted one. */
  city(ctx, w, h, photo) {
    const shore = .55, line = h * .87;                 // where the river begins: in the photo, on the screen
    const scale = Math.max(w / photo.width, h / 1720), tall = photo.height * scale, wide = photo.width * scale;
    const x = (w - wide) * (wide > w * 1.3 ? .9 : .5), y = line - tall * shore;     // phones: the side with the Royal Palace
    const c = makeCanvas(ctx.canvas.width, ctx.canvas.height), g = c.getContext('2d');
    g.scale(c.width / w, c.height / h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(photo, x, y, wide, tall);
    g.globalCompositeOperation = 'destination-in';
    const melt = g.createLinearGradient(0, y + tall * .02, 0, y + tall * .2);
    melt.addColorStop(0, 'rgba(0, 0, 0, 0)'); melt.addColorStop(1, '#000');
    g.fillStyle = melt;
    g.fillRect(0, 0, w, h);
    ctx.drawImage(c, 0, 0, w, h);
    this.measure(c, w, h, { x, y, wide, tall });
  },

  /** What the fireworks need to light the city: where the river is, and how the buildings look when lit. */
  measure(city, w, h, { x, y, wide, tall }) {
    const bank = [[-.01, .521], [.25, .552], [.5, .572], [.65, .598], [.75, .619], [1.01, .659]].map(([a, b]) => [x + a * wide, y + b * tall]);
    const edge = (at) => { const i = clamp(bank.findIndex((p) => p[0] > at), 1, bank.length - 1), [a, b] = [bank[i - 1], bank[i]]; return mix(a[1], b[1], clamp((at - a[0]) / (b[0] - a[0]))); };
    const top = Math.min(edge(0), edge(w)), deep = h - top;
    // The river's shape, on a small sheet
    const river = makeCanvas(Math.ceil(w / 3), Math.ceil(deep / 2)), g = river.getContext('2d');
    g.scale(river.width / w, river.height / deep);
    g.filter = 'blur(1px)';
    g.beginPath();
    g.moveTo(-9, deep + 9);
    for (let i = 0; i <= 24; i++) g.lineTo(mix(-9, w + 9, i / 24), edge(i / 24 * w) - top + 3);
    g.lineTo(w + 9, deep + 9);
    g.fill();
    // Buildings and trees as a flash shows them: the dark parts come up, the lamps do not change
    const from = Math.max(0, y + tall * .1), lit = makeCanvas(Math.min(fx.soft ? 520 : 960, w), 1), high = lit.height = Math.ceil((h - from) * lit.width / w), l = lit.getContext('2d', { willReadFrequently: true });
    l.fillRect(0, 0, lit.width, high);
    l.imageSmoothingQuality = 'high';
    l.drawImage(city, 0, from / h * city.height, city.width, (1 - from / h) * city.height, 0, 0, lit.width, high);
    try {
      const image = l.getImageData(0, 0, lit.width, high), d = image.data;
      for (let i = 0; i < d.length; i += 4) {
        const most = Math.max(d[i], d[i + 1], d[i + 2], 1), v = most / 255, up = (1 - Math.exp(-Math.max(0, v - .075) * 5)) * (1 - v) ** 1.5 * clamp(((i / 4 / lit.width) / high) * 5) * 255;
        for (let k = 0; k < 3; k++) d[i + k] = 255 * mix(1, d[i + k] / most, .5);
        d[i + 3] = up;                                  // only light, never black over the page
      }
      l.putImageData(image, 0, 0);
      this.view = { w, h, top, deep, river, lit, from, edge };
    } catch { this.view = null; }                       // opened as a file: the photo may not be read
  },
};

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

  get night() { return Boolean(this.scene.night); }

  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.setResolution();
    this.unit = Math.sqrt(this.w * this.h);
    this.assets.clear();
    this.buildStars();
    this.buildHorizon();
    this.showScene();
    midnight.paint(this.w, this.h);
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
    if (scene.night) return Promise.resolve({ scene, planets: [] });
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

    let layer = null;                                     // the midnight sky has a layer of its own
    if (!scene.night) {
      this.front = 1 - this.front;
      layer = this.nebulae[this.front];
      layer.width = ready.nebula.width; layer.height = ready.nebula.height;
      layer.getContext('2d').putImageData(ready.nebula, 0, 0);
    }
    this.nebulae.forEach((n) => n.classList.toggle('is-on', n === layer));
    midnight.canvas.classList.toggle('is-on', !layer);
    document.documentElement.style.setProperty('--accent', scene.accent);
    document.documentElement.style.setProperty('--accent-2', scene.accent2);
    this.buildHorizon();
    if (REDUCED) this.draw(0);

    // Prepare the next background quietly, so switching is instant.
    setTimeout(() => this.load(SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length]), 1500);
  }

  /** Without a number: the next one. */
  nextScene(index = this.index + 1) {
    this.index = index % SCENES.length;
    this.showScene();
    $('#sceneName').textContent = this.scene.name;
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
      this.nextMeteor = this.night ? rand(6, 14) : rand(2.5, 7);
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
    if (this.night) return this.drawNight(dt);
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

  /** Over the painted midnight sky: twinkling, shooting stars, and the rush of stars in the last seconds. */
  drawNight(dt) {
    const { ctx } = this;
    for (const s of midnight.sparkle) {
      const g = s.r * 8;
      ctx.globalAlpha = s.seen * (1 - this.away * .7) * Math.max(0, Math.sin(this.time * s.rate + s.phase)) * .75;
      ctx.drawImage(s.sprite, s.x - g, s.y - g, g * 2, g * 2);
    }
    if (celebration.root.hidden) {
      if (this.speed > 3) this.drawStars(dt);
      this.drawMeteors();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  /** On portrait screens, lift upper objects clear of the title. */
  placeY(y) { return this.h > this.w * 1.15 && y < .4 ? y * .66 : y; }

  place(p) {
    const o = this.h > this.w * 1.15 ? p.portrait ?? { y: this.placeY(p.y) } : {};
    return { x: p.x, y: p.y, r: p.r, ...o };
  }

  drawGalaxy({ scene, galaxy }, alpha) {
    if (!galaxy) return;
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


/* Colours that real firework salts burn with */
const FLAME = { red: [255, 52, 38], green: [70, 255, 105], blue: [82, 112, 255], gold: [255, 176, 72], violet: [190, 84, 255], silver: [255, 238, 220] };

/* Kinds of shell. streak: seconds of light trailing each star; sparks: how many it sheds;
   tail: seconds they glow; trace: brightness of the trail when drawn without WebGL */
const SHELLS = {
  peony: { trace: .5, stars: 230, streak: .2, sparks: 14, tail: .34, life: 2.4, drag: 2, fall: .32, head: 13, core: true },
  chrysanthemum: { trace: 1.5, stars: 210, streak: .62, sparks: 60, tail: .95, life: 2.8, drag: 1.7, fall: .3, head: 10 },
  willow: { trace: 4.5, stars: 170, streak: 1.25, sparks: 90, tail: 2.1, life: 4.4, drag: 1.6, fall: .42, head: 7, flame: 'gold' },
  palm: { trace: 4, stars: 28, streak: .85, sparks: 170, tail: 1.5, life: 3.1, drag: 1.6, fall: .42, head: 15, flame: 'gold', thick: 1.9 },
  crackle: { trace: .8, stars: 190, streak: .3, sparks: 40, tail: .6, life: 3, drag: 1.9, fall: .3, head: 11, glitter: true },
  ring: { trace: .8, stars: 90, streak: .26, sparks: 24, tail: .5, life: 2.3, drag: 1.9, fall: .3, head: 12, flat: true },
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

const PHONE = innerWidth < 768;
const MAX_BURSTS = PHONE ? 16 : 24;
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
    const names = ['screen', 'origin', 'wind', 'dpr', 'age', 'life', 'drag', 'fall', 'radius', 'tail', 'sparks', 'head', 'glitter', 'thick', 'streak', 'flame', 'flameLater', 'ground'];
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
      uniform float dpr, age, life, drag, fall, radius, tail, sparks, head, glitter, thick, streak, ground;
      float air(float y) { return 1. - smoothstep(ground - screen.y * .24, ground, y); }     // sparks burn out before they reach the roofs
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
        color = mix(vec3(1., .4, .12), burning(t, span), left) * pow(left, 1.5) * alive * mix(.6, 1.1, depth - .4) * mix(.55, 1.75, pow(hash(star.w + .37), 2.));
        vec2 at = origin + p.xy * depth + across * side * (1. + 1.5 * left) * thick * depth;
        color *= air(at.y);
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
          color = burning(age, span) * fade * flicker * mix(.75, 2.3, pow(hash(seed + .37), 2.));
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
        float low = air(origin.y + p.y * depth);
        color *= low;
        hot *= low;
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
    const tilt = rand(.25, 1.2), turn = rand(0, TAU), squash = rand(.93, 1.05), lean = rand(0, TAU), uneven = rand(.04, .16);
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
      const v = speed * (kind.core && i % 4 === 0 ? rand(.36, .46) : rand(.84, 1.06)) * (1 + uneven * (dx * Math.cos(lean) + dy * Math.sin(lean)));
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

  get busy() { return this.list.length > 0; }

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
      gl.uniform1f(at.ground, this.ground ?? 1e5);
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

/** A sheet of light that fades by itself: blue first and red last, like cooling sparks. */
class LightSheet {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.tone = Uint8Array.from({ length: 2049 }, (_, i) => 255 * (1 - Math.exp(-i / 256)));      // bright light saturates to white
    this.lit = false;
  }

  /** About `pixels` pixels in all, stretched over the screen. */
  resize(w, h, pixels) {
    this.scale = Math.min(1, Math.sqrt(pixels / (w * h)));
    const W = this.W = this.canvas.width = Math.ceil(w * this.scale), H = this.H = this.canvas.height = Math.ceil(h * this.scale);
    this.image = this.ctx.createImageData(W, H);
    this.out = new Uint32Array(this.image.data.buffer);
    this.light = new Float32Array(W * H * 3);
    // A tiny averaged copy, stretched over the screen as soft glow
    const hw = this.hw = Math.ceil(W / 8), hh = Math.ceil(H / 8);
    this.halo = makeCanvas(hw, hh);
    this.haloImage = this.halo.getContext('2d').createImageData(hw, hh);
    this.haloSum = new Float32Array(hw * hh * 3);
  }

  clear() {
    this.light.fill(0);
    this.ctx.clearRect(0, 0, this.W, this.H);
    this.lit = false;
  }

  /** Adds a point of light between pixels. x, y are sheet pixels. */
  add(x, y, r, g, b) {
    const { W, light } = this, X = Math.floor(x), Y = Math.floor(y);
    if (X < 0 || Y < 0 || X >= W - 1 || Y >= this.H - 1) return;
    const fx = x - X, fy = y - Y;
    let i = (Y * W + X) * 3, k = (1 - fx) * (1 - fy);
    light[i] += r * k; light[i + 1] += g * k; light[i + 2] += b * k;
    k = fx * (1 - fy);
    light[i + 3] += r * k; light[i + 4] += g * k; light[i + 5] += b * k;
    i += W * 3; k = (1 - fx) * fy;
    light[i] += r * k; light[i + 1] += g * k; light[i + 2] += b * k;
    k = fx * fy;
    light[i + 3] += r * k; light[i + 4] += g * k; light[i + 5] += b * k;
    this.lit = true;
  }

  /** Shows the light, then lets it fade. `heads`: x, y, r, g, b, strength of the burning stars. */
  paint(dt, [red, green, blue], heads = null) {
    if (!this.lit) return;
    const { light, out, tone, W, H } = this, kr = Math.exp(-dt / red), kg = Math.exp(-dt / green), kb = Math.exp(-dt / blue);
    let any = false;
    const { haloSum, hw } = this;
    haloSum.fill(0);
    for (let y = 0, p = 0, i = 0; y < H; y++) for (let x = 0, row = (y >> 3) * hw; x < W; x++, p++, i += 3) {
      const r = light[i], g = light[i + 1], b = light[i + 2];
      if (r + g + b < .012) { out[p] = 0; if (r) light[i] = light[i + 1] = light[i + 2] = 0; continue; }
      any = true;
      const R = tone[Math.min(2048, r * 256) | 0], G = tone[Math.min(2048, g * 256) | 0], B = tone[Math.min(2048, b * 256) | 0], a = Math.max(R, G, B, 1), q = 255 / a;
      out[p] = (a << 24) | ((B * q) << 16) | ((G * q) << 8) | (R * q);
      const cell = (row + (x >> 3)) * 3;
      haloSum[cell] += R; haloSum[cell + 1] += G; haloSum[cell + 2] += B;
      light[i] = r * kr; light[i + 1] = g * kg; light[i + 2] = b * kb;
    }
    if (heads) for (let n = 0; n < heads.length; n += 6) {
      const x = Math.round(heads[n]), y = Math.round(heads[n + 1]), a = heads[n + 5];
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
      const p = y * W + x, soft = ((a * 150) << 24) | (heads[n + 4] << 16) | (heads[n + 3] << 8) | heads[n + 2];
      for (const q of [p - 1, p + 1, p - W, p + W]) if ((out[q] >>> 24) < a * 150) out[q] = soft;
      out[p] = ((a * 255) << 24) | 0xe8f4ff;
    }
    this.ctx.putImageData(this.image, 0, 0);
    const glow = this.haloImage.data;
    for (let i = 0, o = 0; i < haloSum.length; i += 3, o += 4) {
      const R = haloSum[i] / 40, G = haloSum[i + 1] / 40, B = haloSum[i + 2] / 40, a = Math.max(R, G, B, .01), q = 255 / a;
      glow[o] = R * q; glow[o + 1] = G * q; glow[o + 2] = B * q; glow[o + 3] = a;
    }
    this.halo.getContext('2d').putImageData(this.haloImage, 0, 0);
    this.lit = any;
  }
}

/** The same shells for browsers without WebGL: stars drawn as moving light on a sheet. */
class SoftShells {
  constructor(canvas) {
    this.sheet = new LightSheet(canvas);
    this.list = [];
  }

  get busy() { return this.list.length > 0 || this.sheet.lit; }

  resize(w, h, quality) { this.sheet.resize(w, h, 360000 * quality); }

  clear() { this.list = []; this.sheet.clear(); }

  add(x, y, radius, kind, flame, flameLater) {
    const count = Math.round(kind.stars * .75 * clamp(radius / 170, .5, 1.25)), stars = [], speed = radius * kind.drag;
    const tilt = rand(.25, 1.2), turn = rand(0, TAU), lean = rand(0, TAU), uneven = rand(.04, .16);
    for (let i = 0; i < count; i++) {
      let dx, dy, dz;
      if (kind.flat) {
        const a = i / count * TAU, u = Math.cos(a), v = Math.sin(a) * Math.cos(tilt);
        dx = u * Math.cos(turn) - v * Math.sin(turn); dy = u * Math.sin(turn) + v * Math.cos(turn); dz = Math.sin(a) * Math.sin(tilt);
      } else {
        dz = 1 - 2 * (i + Math.random()) / count;
        const a = i * 2.39996 + rand(-.25, .25), flat = Math.sqrt(1 - dz * dz);
        dx = Math.cos(a) * flat; dy = Math.sin(a) * flat;
      }
      const v = speed * (kind.core && i % 4 === 0 ? rand(.36, .46) : rand(.84, 1.06)) * (1 + dz * .18) * (1 + uneven * (dx * Math.cos(lean) + dy * Math.sin(lean)));
      stars.push({ vx: dx * v, vy: dy * v, life: kind.life * rand(.72, 1.1), phase: rand(0, TAU), rate: rand(26, 60), near: (.85 + dz * .25) * mix(.55, 1.6, Math.random() ** 2), x, y });
    }
    this.list.push({ x, y, kind, stars, age: 0, fall: kind.fall * radius, wind: rand(4, 16), flame: flame.map((c) => c / 255), later: flameLater.map((c) => c / 255) });
    if (this.list.length > MAX_BURSTS) this.list.shift();
  }

  draw(dt, w, h) {
    const { sheet } = this, { scale } = sheet, heads = [], ground = this.ground ?? 1e5;
    this.list = this.list.filter((s) => (s.age += dt) < s.kind.life * 1.1);
    for (const s of this.list) {
      const { kind, age } = s, reach = (1 - Math.exp(-kind.drag * age)) / kind.drag, drop = s.fall * (age - reach) / kind.drag;
      const white = Math.exp(-age * 5) * .85;
      for (const p of s.stars) {
        if (age > p.life) continue;
        const t = age / p.life, turn = clamp((t - .4) * 5), x = s.x + p.vx * reach + s.wind * age, y = s.y + p.vy * reach + drop;
        let fade = 1 - clamp((t - .62) / .38) ** 1.5, flicker = .85 + .15 * Math.sin(age * p.rate + p.phase);
        if (kind.glitter && t > .45) { flicker = Math.max(0, Math.sin(age * p.rate * .6 + p.phase)) ** 6 * 2.4; fade = 1 - clamp((t - .85) / .15); }
        fade *= clamp((ground - y) / (h * .24));         // burnt out before the roofs
        const { flame, later } = s;
        const r = mix(mix(flame[0], later[0], turn), 1, white), g = mix(mix(flame[1], later[1], turn), .93, white), b = mix(mix(flame[2], later[2], turn), .8, white);
        const glow = kind.trace * fade * p.near, dx = (x - p.x) * scale, dy = (y - p.y) * scale, far = Math.hypot(dx, dy), steps = Math.max(1, Math.ceil(far));
        const each = glow * Math.min(1, far + .15);
        for (let n = 1; n <= steps; n++) {              // the path since the last frame, slightly grainy
          const k = n / steps, e = each * rand(.6, 1.3);
          sheet.add(p.x * scale + dx * k, p.y * scale + dy * k, r * e, g * e, b * e);
        }
        p.x = x; p.y = y;
        const shine = fade * Math.min(1, flicker) * p.near;
        if (shine > .06) heads.push(x * scale, y * scale, r * 255, g * 255, b * 255, Math.min(1, shine));
      }
    }
    sheet.paint(dt, [.42, .3, .22], heads);
  }
}

class Effects {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Shells have their own layer above the smoke, so burst centres stay white-hot.
    this.glow = canvas.cloneNode();
    this.glow.id = 'fxGlow';
    canvas.after(this.glow);
    this.quality = 1;            // lowered by the main loop if frames stay slow
    const gl = this.glow.getContext('webgl2', { antialias: false });
    if (gl) try { this.shells = new ShellRenderer(gl); } catch (err) { console.warn('Fireworks without WebGL:', err); }
    this.soft = !this.shells;    // no graphics chip available: the processor draws the light
    if (this.soft) {
      const plain = canvas.cloneNode();                 // a canvas keeps its first context type
      plain.id = 'fxGlow';
      this.glow.replaceWith(plain);
      this.glow = plain;
      this.shells = new SoftShells(plain);
      document.body.classList.add('soft');
    }
    // Lanterns close to us float in front of the fireworks
    this.front = canvas.cloneNode();
    this.front.id = 'fxFront';
    this.front.hidden = true;
    this.glow.after(this.front);
    this.frontCtx = this.front.getContext('2d');
    this.trail = [];
    this.rockets = [];
    this.flashes = [];
    this.light = [0, 0, 0];      // what the bursts throw on the city, red green blue
    this.time = 0;
    this.onExplode = () => {};
    this.dirty = false;
    this.show = null;
    this.resize();
  }

  resize() {
    this.dpr = this.soft ? .7 : Math.min(devicePixelRatio || 1, 1.5);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.front.width = this.canvas.width;
    this.front.height = this.canvas.height;
    this.setSharpness();
  }

  setSharpness() {
    if (this.soft) { this.shells.resize(this.w, this.h, this.quality); return; }
    this.sharp = this.dpr * this.quality;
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
    const from = this.city ? this.city.edge(x) + 8 : this.h, gravity = 420, rise = from - targetY;      // from boats on the river
    this.rockets.push({ x, y: from, vx: rand(-35, 35), vy: -Math.sqrt(2 * gravity * rise), g: gravity, burst });
  }

  explode(x, y, { type = pick(['peony', 'peony', 'chrysanthemum', 'chrysanthemum', 'willow', 'palm', 'crackle', 'ring']), r = mix(.07, .26, Math.random()), scale = 1, flame } = {}) {
    const kind = SHELLS[type], names = Object.keys(FLAME);
    const color = FLAME[flame ?? kind.flame ?? pick(names)];
    const size = r * scale * this.unit * 1.3;
    this.shells.add(x, y, size, kind, color, kind.flame || Math.random() < .6 ? color : FLAME[pick(names)]);
    this.flash(x, y, size, color);
    this.onExplode(x / this.w, r * scale);
  }

  /** The break: a white flash that lights the sky, then thin smoke drifting off. */
  flash(x, y, radius, color) {
    const blaze = { x, y, vx: 0, vy: 0, grow: 0 }, white = glowSprite([255, 236, 208]);
    this.flashes.push({ ...blaze, life: 1, decay: 5, alpha: .95, r: radius * .5, sprite: white });
    if (!this.soft) this.flashes.push({ ...blaze, life: 1, decay: 1.5, alpha: .2, r: radius * 2.6, sprite: glowSprite(color) });
    const power = clamp(radius / this.unit * 4, .25, 1);
    this.light = this.light.map((v, i) => Math.min(1.3, v + mix(color[i], [255, 236, 208][i], .35) / 255 * power));
    const warm = color[0] > color[2];
    for (let i = 0; i < (this.soft ? 1 : 3); i++) {
      this.flashes.push({
        x: x + rand(-.4, .4) * radius, y: y + rand(-.35, .35) * radius, vx: rand(6, 20), vy: rand(-8, 6), grow: radius * .07,
        life: 1, decay: rand(.13, .22), alpha: .11, smoke: true, r: radius * rand(.45, .75), sprite: smokeSprite(warm ? [150, 112, 92] : [104, 106, 140]),
      });
    }
  }

  get unit() { return Math.sqrt(this.w * this.h); }

  /* Show control ---------------------------------------------------------- */
  startShow() {
    this.stopShow();
    if (REDUCED) return;
    this.shells.clear();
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

    // First the opening bursts, then steady fireworks that calm down after a while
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
    const busy = this.trail.length || this.rockets.length || this.shells.busy || this.flashes.length || this.lanterns;
    if (!busy && !this.dirty) return;                 // nothing on screen: no work
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this.dirty = Boolean(busy);

    this.time += dt;
    this.light = this.light.map((v) => v * Math.exp(-dt * 2.4));
    const { city } = this;
    this.shells.ground = city ? city.top : undefined;
    if (city) this.lightCity(city);
    this.front.hidden = !this.lanterns;
    if (this.lanterns) {
      this.frontCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.frontCtx.clearRect(0, 0, this.w, this.h);
      this.lanterns.draw(ctx, this.frontCtx, dt, this.w, this.h, this.quality);
    }
    ctx.globalCompositeOperation = 'lighter';
    this.drawFlashes(dt);
    this.drawRockets(dt);
    this.shells.draw(dt, this.w, this.h, this.sharp);
    this.drawGlow();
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

  /** The painted city, while it is what we see behind the show. */
  get city() {
    const { view } = midnight;
    return this.show && sky.night && view?.w === this.w && view.h === this.h ? view : null;
  }

  /** Every burst lights the buildings for a moment, and the river mirrors the sky. */
  lightCity({ top, deep, river, lit, from }) {
    const { ctx, w, h, time, light } = this, level = Math.min(1, Math.max(...light));
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    if (level > .03) {
      const t = this.tinted ??= makeCanvas(1, 1);
      if (t.width !== lit.width || t.height !== lit.height) { t.width = lit.width; t.height = lit.height; }
      const g = t.getContext('2d');
      g.globalCompositeOperation = 'copy';
      g.drawImage(lit, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = rgba(light.map((v) => Math.round(v / Math.max(...light) * 255)));
      g.fillRect(0, 0, t.width, t.height);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(lit, 0, 0);
      ctx.globalAlpha = level * .6;
      ctx.drawImage(t, 0, from, w, h - from);
    }

    if (!this.soft || (this.turn = !this.turn) || !this.mirror) this.mirrorSky(top, river);      // without a graphics chip: every second frame
    const m = this.mirror;
    ctx.globalAlpha = 1;
    ctx.drawImage(m, 0, top, w, deep);
    ctx.globalAlpha = this.soft ? .15 : .8;
    ctx.drawImage(m, 0, top, w, deep);                  // again: the river is a bright mirror at night
    ctx.globalCompositeOperation = 'source-over';
  }

  /** The river's picture of the sky, kept in `this.mirror`. */
  mirrorSky(top, river) {
    const { w, h, time } = this;
    // The sky as the water sees it: small and soft
    const s = this.above ??= makeCanvas(1, 1), W = Math.ceil(w / 10), H = Math.ceil(top / 10);
    if (s.width !== W || s.height !== H) { s.width = W; s.height = H; }
    const g = s.getContext('2d'), k = W / w, { sheet } = this.shells, halo = sheet ? sheet.lit && sheet.halo : this.halo;
    g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    if (halo) g.drawImage(halo, 0, 0, (sheet ? halo.width * 8 / sheet.scale : w) * k, (sheet ? halo.height * 8 / sheet.scale : h) * k);
    for (const p of this.lanterns?.list ?? []) {
      if (!(p.y < top)) continue;
      const r = Math.max(6, p.size * p.scale * .75) * k;
      g.globalAlpha = p.seen * .8;
      g.drawImage(this.lanterns.halo, p.x * k - r, p.y * k - r * 1.6, r * 2, r * 3.2);
    }
    // Mirrored in thin rows, each pushed aside by its own wave; waves look larger close by
    const m = this.mirror ??= makeCanvas(1, 1);
    if (m.width !== river.width || m.height !== river.height) { m.width = river.width; m.height = river.height; }
    const o = m.getContext('2d');
    o.globalCompositeOperation = 'source-over';
    o.globalAlpha = 1;
    o.clearRect(0, 0, m.width, m.height);
    for (let y = 0; y < m.height;) {
      const near = y / m.height, row = 1 + Math.round(near * 1.5), wave = Math.sin(y * 1.9 / row - time * 3.1) + Math.sin(y * .73 + time * 1.9);
      const band = Math.max(1, H * .34), at = clamp(1 - near ** .85) * (H - band);
      o.globalAlpha = clamp(.55 + .16 * Math.sin(y * 2.3 / row + time * 4.3) + .08 * wave) * mix(1, .6, near);
      o.drawImage(s, 0, at, W, band, wave * (1 + near * 3.5), y, m.width, row);
      y += row;
    }
    o.globalAlpha = 1;
    o.globalCompositeOperation = 'destination-in';
    o.drawImage(river, 0, 0);
  }

  /** Light spilling into the air: a tiny copy of the fireworks, stretched back softly. */
  drawGlow() {
    const { ctx } = this;
    ctx.imageSmoothingEnabled = true;
    const spread = (halo, sheet, strength = .75) => {
      const w = sheet ? halo.width * 8 / sheet.scale : this.w, h = sheet ? halo.height * 8 / sheet.scale : this.h;
      ctx.globalAlpha = strength;
      ctx.drawImage(halo, 0, 0, w, h);
      if (this.soft || sheet) return;
      ctx.globalAlpha = .35;                            // a second, wider and fainter ring
      ctx.drawImage(halo, -w * .012, -h * .02, w * 1.024, h * 1.04);
    };
    if (this.soft) { if (this.shells.sheet.lit) spread(this.shells.sheet.halo, this.shells.sheet); return; }
    const w = Math.ceil(this.w / 12), h = Math.ceil(this.h / 12);
    this.halo ??= makeCanvas(w, h);
    if (this.halo.width !== w || this.halo.height !== h) { this.halo.width = w; this.halo.height = h; }
    const g = this.halo.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.glow, 0, 0, w, h);
    spread(this.halo, null);
  }

  drawFlashes(dt) {
    this.flashes = this.flashes.filter((f) => (f.life -= dt * f.decay) > 0);
    const shine = Math.min(1, Math.max(...this.light));
    for (const f of this.flashes) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.grow * dt;
      this.ctx.globalAlpha = f.life * f.alpha * (f.smoke ? .6 + shine : 1);      // new bursts light the old smoke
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
    // A failed download is tried again, so one bad moment cannot silence midnight.
    this.song.addEventListener('error', () => this.retrySong());
    if (this.song.error) this.retrySong();              // it failed before this script ran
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

  retrySong() {
    clearTimeout(this.songRetry);
    this.songRetry = setTimeout(() => {
      this.song.load();
      if (this.playing) this.startSong();
    }, 2000);
  }

  startSong({ fallback = false } = {}) {
    this.setPlaying(true);
    this.song.muted = this.muted;
    this.fadeSong();
    this.song.play().catch((err) => {
      // Blocked: the next click or key starts it. Not loaded: the fanfare fills in until a retry works.
      if (err.name !== 'NotSupportedError') return;
      this.retrySong();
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

  start() {
    this.returnFocus = document.activeElement;
    $('#celebrationNote').textContent = 'The universe has turned the page. Make it a beautiful one.';
    const stage = $('#celebrationStage');
    stage.replaceChildren($('#celebrationTemplate').content.cloneNode(true));   // fresh nodes restart the CSS animations
    this.root.hidden = false;
    document.body.classList.add('celebrating');
    this.behind.forEach((el) => { el.inert = true; });
    $('#celebrationClose').focus({ preventScroll: true });
    sky.targetSpeed = 1;
    if (sky.index) sky.nextScene(0);                      // every celebration opens over Phnom Penh
    sky.draw(0);
    fx.startShow();
    audio.celebrate();
    wishes.start();
  },

  stop() {
    wishes.stop();
    this.root.hidden = true;
    document.body.classList.remove('celebrating');
    this.behind.forEach((el) => { el.inert = false; });
    this.returnFocus?.focus?.({ preventScroll: true });
    sky.targetSpeed = 1;
    fx.stopShow();
    audio.endCelebration();
  },
};

/* New Year wishes. Edit these lines to say what you want. */
const WISHES = [
  'សួស្តីឆ្នាំថ្មី ២០២៧',
  'May 2027 bring you good health and happiness',
  'May your family always be safe and close',
  'May your dreams come true this year',
  'May every day give you a reason to smile',
  'May your hard work bring success',
  'May the world have more peace and love',
  'Thank you for being here. Happy New Year!',
];
const LANTERN_WORDS = ['Health', 'Love', 'Peace', 'Family', 'Success', 'Happiness', 'Good luck', 'Hope', 'Friends', 'Joy'];

/* A paper sky lantern, painted once: thin creased paper lit from inside by a flame, seen a little from below */
const LANTERN = { W: 300, H: 400, rim: 356, open: 86, tilt: 19 };   // rim: height of the opening, open: half its width

function paintLantern() {
  const { W, H, rim, open, tilt } = LANTERN, c = makeCanvas(W, H), ctx = c.getContext('2d'), img = ctx.createImageData(W, H);
  // Smooth random folds: a few soft waves at random places
  const waves = Array.from({ length: 9 }, (_, i) => ({ fx: rand(1, 3 + i * 1.5), fy: rand(-5, 5), p: rand(0, TAU), a: rand(.5, 1) / (1 + i * .35) }));
  const folds = (x, y) => waves.reduce((sum, w) => sum + Math.sin(x * w.fx + y * w.fy + w.p) * w.a, 0) / 3;
  // Small dents that melt into each other, like tissue that was crumpled and opened again. Worked out on a coarse grid.
  const dents = Array.from({ length: 130 }, () => [rand(-1.7, 1.7), rand(-.1, 1.1), rand(-1, 1), rand(-1, 1)]), GX = 72, GY = 88, grid = new Float32Array((GX + 1) * (GY + 1));
  for (let j = 0, n = 0; j <= GY; j++) for (let i = 0; i <= GX; i++, n++) {
    let sum = 0, all = 1e-9;
    for (const d of dents) {
      const x = (i / GX - .5) * 3.2 - d[0], y = j / GY * 1.05 - d[1], far = x * x + y * y * 2.2;
      if (far > .12) continue;
      const weight = Math.exp(-far * 190);
      sum += weight * (x * d[2] + y * d[3] * 1.5); all += weight;
    }
    grid[n] = sum / all;
  }
  const crumple = (a, v) => {
    const x = clamp(a / 3.2 + .5) * (GX - .01), y = clamp(v / 1.05) * (GY - .01), i = Math.floor(x), j = Math.floor(y), n = j * (GX + 1) + i;
    return mix(mix(grid[n], grid[n + 1], x - i), mix(grid[n + GX + 1], grid[n + GX + 2], x - i), y - j);
  };
  const ramp = [[46, 10, 4], [120, 32, 8], [196, 82, 24], [240, 142, 52], [255, 200, 112], [255, 240, 200]];
  const top = 12, tall = rim - top;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y - top) / tall, dx = x + .5 - W / 2;
    if (v < 0) continue;
    // Outline: a rounded crown, widest near the top, narrowing to the opening
    const dome = v < .24 ? Math.sqrt(1 - ((.24 - v) / .24) ** 2.3) : 1;
    let half = mix(136, open, Math.max(0, (v - .2) / .8) ** 1.35) * dome;
    if (v > 1) half = open * Math.sqrt(Math.max(0, 1 - ((y - rim) / tilt) ** 2));
    else half += Math.sin(v * 9 + (dx > 0 ? 1 : 4)) * 1.6 * dome * Math.min(1, (1 - v) * 8);
    const edge = clamp(half - Math.abs(dx) + .5);
    if (!edge) continue;
    const u = clamp(dx / Math.max(1, half), -1, 1), i = (y * W + x) * 4;
    const inside = ((dx / open) ** 2 + ((y - rim) / tilt) ** 2) < 1;
    const angle = Math.asin(u * .98);
    const crease = folds(angle * 2, v * 3), near = folds(angle * 2 + .05, v * 3 + .02);
    // Light from the flame: strongest low in the middle, weaker up and towards the edges
    const away = Math.hypot(dx / 150, (y - rim + 40) / 330);
    let light = 1.0 * Math.exp(-away * away * 1.15) + .1;
    light *= mix(.62, 1, Math.sqrt(1 - u * u));
    light += (near - crease) * .45 + crease * .02;                     // creases catch the light
    light += crumple(angle, v) * .65 * mix(1, .5, clamp(v));  // thin paper that was folded in a packet
    const seam = Math.min(...[-.62, .05, .7].map((s) => Math.abs(angle - s - (v - .5) * .04)));
    light -= .1 * Math.exp(-((seam / .018) ** 2));                      // glued paper seams
    light += (Math.random() - .5) * .035;                               // paper fibres
    if (inside) light = .8 + .3 * Math.exp(-((dx / 42) ** 2));          // the glowing inner wall
    const at = clamp(light) * (ramp.length - 1), n = Math.min(ramp.length - 2, Math.floor(at));
    for (let k = 0; k < 3; k++) img.data[i + k] = mix(ramp[n][k], ramp[n + 1][k], at - n);
    img.data[i + 3] = 255 * edge * mix(.9, 1, clamp(light));
  }
  ctx.putImageData(img, 0, 0);
  // Bamboo ring, the wires that hold the burner, and the flame
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6b2c0c';
  ctx.beginPath(); ctx.ellipse(W / 2, rim, open, tilt, 0, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(90, 36, 10, .8)';
  ctx.beginPath(); ctx.moveTo(W / 2 - open, rim); ctx.lineTo(W / 2 + open, rim); ctx.moveTo(W / 2 - 20, rim - tilt); ctx.lineTo(W / 2 + 20, rim + tilt); ctx.stroke();
  ctx.fillStyle = '#3a1606';
  ctx.beginPath(); ctx.ellipse(W / 2, rim + 1, 15, 5, 0, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  const blaze = ctx.createRadialGradient(W / 2, rim - 16, 0, W / 2, rim - 16, 60);
  blaze.addColorStop(0, 'rgba(255, 240, 190, .95)'); blaze.addColorStop(.25, 'rgba(255, 200, 100, .5)'); blaze.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = blaze;
  ctx.fillRect(0, rim - 80, W, 124);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fffbe6';
  ctx.beginPath(); ctx.moveTo(W / 2, rim - 40); ctx.quadraticCurveTo(W / 2 + 17, rim - 8, W / 2, rim); ctx.quadraticCurveTo(W / 2 - 17, rim - 8, W / 2, rim - 40); ctx.fill();
  return c;
}

/** The painted lantern with words written on it in ink, bent around the paper. */
function writeLantern(paper, text, sharp = 1) {          // sharp: 2 for lanterns shown large
  const { W, H } = LANTERN, c = makeCanvas(W * sharp, H * sharp), ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(sharp, sharp);
  ctx.drawImage(paper, 0, 0);
  const ink = makeCanvas(W * sharp, H * sharp), pen = ink.getContext('2d'), wide = 204;
  pen.scale(sharp, sharp);
  const words = Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)].map((s) => s.segment) : text.split(/(?<= )/);
  const parts = words.flatMap((word) => word.length > 18 ? word.match(/.{1,14}/gu) : word);    // very long words continue on the next line
  let size = 84, lines;
  for (; size > 15; size -= 1) {                       // the biggest writing that fits
    pen.font = `${size}px "Caveat Brush", "Noto Sans Khmer", sans-serif`;
    lines = [''];
    for (const part of parts) {
      if (pen.measureText(lines.at(-1) + part.trimEnd()).width > wide && lines.at(-1).trim()) lines.push('');
      lines[lines.length - 1] += lines.at(-1) ? part : part.trimStart();
    }
    if (lines.length * size * 1.05 < 190 && lines.every((l) => pen.measureText(l.trim()).width <= wide)) break;
  }
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#2a0d04';
  pen.shadowColor = 'rgba(60, 16, 4, .7)';              // ink soaks a little into the paper
  pen.shadowBlur = 2.5 * sharp;
  lines.forEach((line, i) => {                          // written by hand: never quite straight
    pen.save();
    pen.translate(W / 2, 168 + (i - (lines.length - 1) / 2) * size * 1.05);
    pen.rotate(rand(-.045, .03));
    pen.fillText(line.trim(), 0, 0, wide);
    pen.restore();
  });
  // The brush runs dry in places, and the flame shines through
  pen.shadowBlur = 0;
  pen.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) {
    pen.globalAlpha = rand(.06, .22);
    pen.fillRect(rand(30, W - 60), rand(70, 270), rand(12, 50), rand(.5, 1.6));
  }
  ctx.globalAlpha = .9;
  ctx.globalCompositeOperation = 'multiply';            // folds of the paper stay visible under the ink
  const R = 128;
  for (let x = W / 2 - 114; x < W / 2 + 114; x += 1 / sharp) {    // one column at a time, round the curve
    const bend = Math.asin((x - W / 2) / R), from = W / 2 + bend * R * .93;
    ctx.drawImage(ink, from * sharp, 0, 1, H * sharp, x, -9 * (1 - Math.cos(bend)) * 1.4, 1 / sharp, H);
  }
  return c;
}

/** 0 for a word or two, up to 1 for a long text: longer texts get bigger lanterns. */
const longText = (text) => clamp(([...text].length - 12) / 88) ** .7;

const lanternPapers = [];
function preparePapers() {
  while (lanternPapers.length < 3) lanternPapers.push(paintLantern());
  return lanternPapers;
}

/**
 * Where a lantern is after `t` seconds. It climbs steadily, and above `line` it also drifts away from us:
 * slower and smaller, towards a far point at `vanish`. `scale` 1 is close by, OUT is only a dot of light.
 */
function flight({ from, line, vanish, speed }, t) {
  const climb = Math.max(0, (from - line) / speed), start = Math.min(from, line);
  if (t < climb) return { y: from - speed * t, scale: 1 };
  const far = Math.max(speed / (start - vanish), .15) * (t - climb);
  return { y: vanish + (start - vanish) / (1 + far), scale: 1 / (1 + far * far / (1 + far)) };
}
const OUT = .11;

/** A random place across the whole screen (0 to 1), not close to the last ones so lanterns do not cover each other. */
const lastPlaces = [];
function anywhere(margin) {
  const tries = Array.from({ length: 8 }, () => rand(margin, 1 - margin));
  const room = (x) => Math.min(1, ...lastPlaces.map((p) => Math.abs(p - x)));
  const x = tries.find((x) => room(x) > .2) ?? tries.sort((a, b) => room(b) - room(a))[0];
  lastPlaces.push(x);
  if (lastPlaces.length > 2) lastPlaces.shift();
  return x;
}

/** The crowd of lanterns in the sky: large ones close by, many small ones far away. */
class LanternCrowd {
  constructor() {
    this.max = PHONE ? 20 : fx.soft ? 30 : 38;
    this.list = [];
    this.time = 0;
    this.next = 2.2;                                    // seconds until the first one
    // The same lantern in a few sizes: small copies are sharper and faster to draw
    this.sizes = [10, 20, 36, 64, 110];
    this.sprites = preparePapers().map((paper) => this.sizes.map((w) => {
      let from = paper;
      while (from.width > w * 2) from = this.shrink(from, from.width / 2);
      return this.shrink(from, w);
    }));
    this.halo = glowSprite([255, 142, 50]);
  }

  shrink(from, w) {
    const c = makeCanvas(Math.round(w), Math.round(w * LANTERN.H / LANTERN.W)), ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(from, 0, 0, c.width, c.height);
    return c;
  }

  /** One more lantern. With a word it is a near one. */
  release(w, h, word = null) {
    const near = word ? 1 : Math.random() ** 1.9, depth = rand(.82, 1.1), dense = fx.dpr;
    const size = word ? (PHONE ? 74 : 116) * depth * mix(1, 1.7, longText(word)) : mix(15, PHONE ? 46 : 78, near);
    let images = pick(this.sprites);
    if (word) {
      const large = this.shrink(writeLantern(pick(preparePapers()), word), Math.min(LANTERN.W, size * dense));
      images = [large.width / 4, large.width / 2].map((s) => this.shrink(large, s)).concat(large);
    }
    this.list.push({
      near, size, images, age: 0,
      x: (word ? anywhere(size * .6 / w) : rand(-.05, 1)) * w,
      path: { from: near > .3 ? h + size : h * rand(.74, 1), line: h * rand(.38, .52), vanish: h * rand(.02, .2), speed: size * .55 + 11 },    // far ones start at the horizon
      wind: word ? 1 : mix(2, 9, near), swing: rand(.35, .7), phase: rand(0, TAU), beat: rand(5, 9),
    });
    this.list.sort((a, b) => a.near - b.near);
  }

  /** Far lanterns go on `back`, behind the fireworks; near ones on `front`. */
  draw(back, front, dt, w, h, quality) {
    this.time += dt;
    this.next -= dt;
    if (this.next <= 0 && this.list.length < 90 && this.list.filter((p) => p.scale > .45).length < this.max * quality) {
      this.release(w, h);
      this.next = this.time < 14 ? rand(.15, .45) : rand(.5, 1.3);                  // many together at first
    }
    back.imageSmoothingEnabled = front.imageSmoothingEnabled = true;
    for (const p of this.list) {
      const ctx = p.near > .3 ? front : back;
      p.age += dt;
      const { y, scale } = flight(p.path, p.age), size = p.size * scale;
      p.scale = scale;
      p.x += (p.wind + 5 * (1 - scale) + Math.sin(p.age * p.swing + p.phase) * p.size * .08) * scale * dt;     // more wind higher up
      // At the end the flame burns low, trembles and goes out
      const left = clamp((scale - OUT) / .07), dying = left < 1 ? left * (.65 + .35 * Math.sin(p.age * 17 + p.phase)) : 1;
      const seen = Math.min(1, p.age / 2) * mix(.62, 1, p.near) * dying;
      const flame = .82 + .1 * Math.sin(p.age * p.beat + p.phase) + .08 * Math.sin(p.age * p.beat * 2.7);
      p.y = y; p.seen = seen * flame;                                                // for the mirror in the river
      const glow = Math.max(9, size * 3.1);
      ctx.globalAlpha = seen * flame * mix(.95, .42, clamp(size / 22));             // far away only the light is left
      ctx.drawImage(this.halo, p.x - glow / 2, y - glow * .42, glow, glow);
      if (size < 4) continue;
      ctx.globalAlpha = seen;
      const tall = size * LANTERN.H / LANTERN.W * mix(.78, 1, scale);               // high up we look at it from below
      const tilt = Math.sin(p.age * p.swing * 1.3 + p.phase) * .06, dense = fx.dpr;
      ctx.translate(p.x, y);
      ctx.rotate(tilt);
      ctx.drawImage(p.images.find((c) => c.width >= size * dense) ?? p.images.at(-1), -size / 2, -tall / 2, size, tall);
      ctx.rotate(-tilt);
      ctx.translate(-p.x, -y);
    }
    this.list = this.list.filter((p) => p.scale > OUT && p.x < w + p.size * 2);
    back.globalAlpha = front.globalAlpha = 1;
  }
}

const wishes = {
  start() {
    this.stop();
    $('#wishSent').textContent = '';
    let line = 0, word = 0;
    const say = () => {
      const text = WISHES[line++ % WISHES.length];
      $('#wishLine').replaceChildren(Object.assign(document.createElement('span'), { textContent: text, lang: /[\u1780-\u17ff]/.test(text) ? 'km' : 'en' }));
    };
    const send = () => { if (!document.hidden) fx.lanterns.release(fx.w, fx.h, LANTERN_WORDS[word++ % LANTERN_WORDS.length]); };
    // The first wish waits for the big 2027
    this.opening = setTimeout(() => { say(); this.lines = setInterval(say, 4.6 * SECOND); }, 3 * SECOND);
    if (REDUCED) return;
    fx.lanterns = new LanternCrowd();
    this.first = setTimeout(send, 3.5 * SECOND);
    this.words = setInterval(send, (PHONE ? 5 : 3.2) * SECOND);
  },

  stop() {
    clearTimeout(this.opening);
    clearInterval(this.lines);
    clearInterval(this.words);
    clearTimeout(this.first);
    fx.lanterns = null;
    fx.dirty = true;
    $('#lanterns').replaceChildren();
    $('#wishLine').replaceChildren();
  },

  /** The visitor's own wish: a big lantern in front of everything. */
  lantern(text) {
    const el = document.createElement('div'), body = document.createElement('div');
    el.className = 'lantern';
    el.append(body);
    const long = longText(text);                        // big ones also fly slower, so there is time to read
    const look = { x: `${anywhere(.1) * 100}%`, w: `${PHONE ? mix(8, 15, long) : mix(11, 21, long)}rem`, beat: `${rand(-3, 0)}s` };
    // Shrunk once to the size it is shown at, so the browser has less to do in every frame
    const full = writeLantern(pick(preparePapers()), text, 2), wide = Math.min(full.width, Math.round(parseFloat(look.w) * 16 * Math.min(2, devicePixelRatio || 1)));
    const shown = makeCanvas(wide, Math.round(wide * LANTERN.H / LANTERN.W)), pen = shown.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(full, 0, 0, shown.width, shown.height);
    body.append(shown);
    for (const [name, value] of Object.entries(look)) el.style.setProperty(`--${name}`, value);
    $('#lanterns').append(el);
    // The same flight as the others, prepared as an animation
    const tall = el.offsetHeight, h = innerHeight, drift = rand(-.04, .04) * innerWidth;
    const path = { from: h + tall * .55, line: h * .5, vanish: h * rand(.04, .1), speed: (h * .5 + tall * .55) / mix(8, 13, long) };
    const frames = [];
    for (let t = 0; ; t += .25) {
      const { y, scale } = flight(path, t);
      frames.push({ transform: `translate(${drift * (1 - scale)}px, ${y - tall / 2}px) scale(${scale * .97 + .03})`, opacity: Math.min(1, t, Math.max(0, (scale - OUT) / .07)) });
      if (scale <= OUT) break;
    }
    el.animate(frames, { duration: frames.length * 250 / SHOW_SPEED, fill: 'both' }).onfinish = () => el.remove();
  },

  /** The visitor's wish: it stays on this page and is not saved or sent anywhere. */
  make(text) {
    if (!text) return;
    $('#wishSent').textContent = 'Your wish is flying into 2027 ✨';
    if (REDUCED) return;
    this.lantern(text);
    for (const x of [.2, .5, .8]) fx.launch(x * fx.w, rand(.1, .25) * fx.h, { flame: 'gold', r: .15 });
  },
};

// Painted while the page is quiet, so midnight does not have to wait for it
(window.requestIdleCallback ?? setTimeout)(preparePapers);
document.fonts?.load('40px "Caveat Brush"').catch(() => {});      // the writing on the lanterns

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
  $('#sceneBtn').addEventListener('click', () => sky.nextScene());

  const full = $('#fullscreenBtn');
  if (!document.fullscreenEnabled) full.hidden = true;      // e.g. Safari on iPhone
  full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
  document.addEventListener('fullscreenchange', () => {
    const on = Boolean(document.fullscreenElement);
    setButton(full, { icon: on ? 'fa-compress' : 'fa-expand', label: on ? 'Exit fullscreen' : 'Enter fullscreen', pressed: on });
  });

  $('#wishForm').addEventListener('submit', (e) => {
    e.preventDefault();
    wishes.make($('#wishInput').value.trim());
    $('#wishInput').value = '';
  });
  $('#celebrationClose').addEventListener('click', () => celebration.stop());
  document.addEventListener('keydown', (e) => { 
    if (e.key !== 'Escape' || celebration.root.hidden) return;
    celebration.stop();
  });

  // The first interaction anywhere allows the midnight sound to play later.
  for (const type of ['pointerup', 'keydown']) addEventListener(type, (e) => { $('#soundHint').hidden = true; if (!e.target.closest?.('#musicBtn')) audio.unlock(); }, { once: true });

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

/** Speed of the fireworks and lanterns: 1 is normal, .8 is calmer. The clock and the song are not changed. */
const SHOW_SPEED = .8;

/** One loop drives both canvases; resolution drops only if frames stay slow. */
function startLoop() {
  let last = performance.now(), average = 16, settled = 0, skyTime = 0, frames = 0;
  const frame = (now) => {
    const elapsed = now - last, dt = clamp(elapsed / 1000, 0, .05);
    last = now;
    if (elapsed < 250) average += (elapsed - average) * .03;
    settled += dt;
    const party = !celebration.root.hidden;
    if (party && settled > 2 && average > (fx.soft ? 36 : 20) && fx.quality > .65) {
      fx.quality -= .2;
      fx.setSharpness();
      settled = 0;
    }
    if (settled > 3 && average > 24 && sky.quality > .6) {
      sky.quality -= .2;
      sky.setResolution();
      settled = 0;
    }
    // Behind the fireworks a few updates a second are enough; without a graphics chip only while the background changes.
    skyTime += dt;
    if (!REDUCED && (!party || (fx.soft ? sky.fade < 1 : ++frames % (sky.night ? 6 : 2) === 0))) { sky.update(skyTime); sky.draw(skyTime); skyTime = 0; }
    else if (party && fx.soft) skyTime = 0;
    fx.frame(dt * SHOW_SPEED);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

$('#timezone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' ');
$('#sceneName').textContent = sky.scene.name;
bindControls();
countdown.run();
if (REDUCED) sky.draw(0);
startLoop();
