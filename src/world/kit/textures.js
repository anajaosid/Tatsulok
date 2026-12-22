// Procedural pixel-art textures drawn on small canvases at ~16 texels per
// world unit. Everything is generated in code, so there are no image assets
// to download.

import * as THREE from 'three';
import { seeded, hashString } from '../../core/util.js';

export const TEXEL = 16;
const cache = new Map();

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasTexture(c, { repeat = true, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mip ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mip;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((n >> 16) & 255) * f));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) * f));
  const b = Math.min(255, Math.max(0, (n & 255) * f));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
};

function speckle(g, w, h, rnd, base, amount, density = 0.35) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (rnd() < density) {
        g.fillStyle = shade(base, 1 + (rnd() - 0.55) * amount);
        g.fillRect(x, y, 1, 1);
      }
    }
}

function blotches(g, w, h, rnd, color, count, size, alpha) {
  g.fillStyle = color;
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const cx = rnd() * w;
    const cy = rnd() * h;
    for (let k = 0; k < size; k++) {
      g.fillRect((((cx + (rnd() - 0.5) * size) | 0) + w) % w, (((cy + (rnd() - 0.5) * size * 0.6) | 0) + h) % h, 2, 2);
    }
  }
  g.globalAlpha = 1;
}

function cracks(g, w, h, rnd, color, count) {
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    for (let k = 0; k < 14; k++) {
      g.fillRect(x | 0, y | 0, 1, 1);
      x += rnd() < 0.5 ? 1 : rnd() - 0.5;
      y += rnd() < 0.5 ? 1 : 0;
    }
  }
}

const DEFS = {
  grain: [32, 32, (g, w, h, r) => speckle(g, w, h, r, '#f2f2f2', 0.22, 0.45)],
  concrete: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#b9b8b3', 0.3, 0.5);
    blotches(g, w, h, r, '#8f8d86', 10, 8, 0.25);
    cracks(g, w, h, r, '#77766f', 2);
  }],
  concrete_dirty: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#a7a49b', 0.4, 0.55);
    blotches(g, w, h, r, '#56534a', 18, 10, 0.3);
    for (let i = 0; i < 9; i++) {
      const x = (r() * w) | 0;
      g.fillStyle = 'rgba(50,46,38,0.28)';
      g.fillRect(x, 0, 1 + ((r() * 2) | 0), (8 + r() * 40) | 0);
    }
    cracks(g, w, h, r, '#4c4a44', 5);
  }],
  chb: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#a9a69f', 0.3, 0.5);
    g.fillStyle = '#6e6b65';
    for (let y = 0; y < h; y += 8) {
      g.fillRect(0, y, w, 1);
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = off; x < w; x += 16) g.fillRect(x, y, 1, 8);
    }
    blotches(g, w, h, r, '#5d594f', 3, 6, 0.3);
  }],
  painted: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#eeeeee', 0.12, 0.3);
    blotches(g, w, h, r, '#8b857b', 5, 7, 0.35);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(80,70,60,0.18)';
      g.fillRect((r() * w) | 0, 0, 1, (10 + r() * 30) | 0);
    }
    cracks(g, w, h, r, '#9a948a', 1);
  }],
  painted_clean: [32, 32, (g, w, h, r) => speckle(g, w, h, r, '#f4f4f4', 0.07, 0.25)],
  yero: [32, 32, (g, w, h, r) => {
    for (let x = 0; x < w; x++) {
      const k = x % 4;
      g.fillStyle = ['#c9cbca', '#a9acad', '#82868a', '#a9acad'][k];
      g.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() < 0.6 ? 'rgba(130,70,35,0.7)' : 'rgba(96,52,28,0.8)';
      g.fillRect((r() * w) | 0, (r() * h) | 0, 1 + ((r() * 2) | 0), 1 + ((r() * 4) | 0));
    }
    g.fillStyle = '#5b5e61';
    for (let x = 1; x < w; x += 8) g.fillRect(x, 2, 1, 1);
  }],
  rust: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#8a5a3c', 0.7, 0.7);
    blotches(g, w, h, r, '#4a2f20', 8, 6, 0.6);
    blotches(g, w, h, r, '#b57a4a', 6, 4, 0.5);
  }],
  metal: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#c4c6c8', 0.15, 0.3);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(0, 3, w, 1);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.fillRect(0, h - 4, w, 1);
  }],
  wood: [32, 32, (g, w, h, r) => {
    for (let y = 0; y < h; y += 8) {
      const base = ['#a7784d', '#9a6c43', '#b08055', '#94673f'][(y / 8) % 4];
      g.fillStyle = base;
      g.fillRect(0, y, w, 8);
      g.fillStyle = shade(base, 0.7);
      g.fillRect(0, y, w, 1);
      for (let i = 0; i < 10; i++) {
        g.fillStyle = shade(base, r() < 0.5 ? 0.82 : 1.12);
        g.fillRect((r() * w) | 0, y + 1 + ((r() * 6) | 0), 3 + ((r() * 7) | 0), 1);
      }
      g.fillStyle = shade(base, 0.6);
      g.fillRect((r() * w) | 0, y, 1, 8);
    }
  }],
  tile: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#e7e4da', 0.08, 0.3);
    g.fillStyle = '#a9a498';
    for (let i = 0; i < w; i += 8) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
  }],
  checker: [32, 32, (g, w, h, r) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 ? '#d9d2bf' : '#8d5b4a';
        g.fillRect(x * 8, y * 8, 8, 8);
      }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect((r() * w) | 0, (r() * h) | 0, 1, 1);
    }
  }],
  asphalt: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#6a6a6a', 0.5, 0.65);
    blotches(g, w, h, r, '#3c3c3c', 8, 10, 0.4);
    cracks(g, w, h, r, '#333333', 4);
  }],
  sidewalk: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#a19d94', 0.25, 0.5);
    g.fillStyle = '#726e66';
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, 0, 1, h);
    g.fillRect(16, 0, 1, h);
    blotches(g, w, h, r, '#66625a', 3, 5, 0.3);
  }],
  marble: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#f1ede4', 0.05, 0.3);
    g.fillStyle = 'rgba(150,140,125,0.45)';
    for (let i = 0; i < 6; i++) {
      let x = r() * w;
      let y = r() * h;
      for (let k = 0; k < 40; k++) {
        g.fillRect(x | 0, y | 0, 1, 1);
        x += r() * 1.6;
        y += r() - 0.45;
      }
    }
    g.fillStyle = '#d8cfbf';
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, 0, 1, h);
    g.fillRect(32, 0, 1, h);
  }],
  parquet: [32, 32, (g, w, h, r) => {
    for (let y = 0; y < h; y += 8)
      for (let x = 0; x < w; x += 8) {
        const vert = ((x + y) / 8) % 2;
        const base = r() < 0.5 ? '#b98b58' : '#a97c4c';
        g.fillStyle = base;
        g.fillRect(x, y, 8, 8);
        g.fillStyle = shade(base, 0.75);
        for (let i = 0; i < 8; i += 2) vert ? g.fillRect(x + i, y, 1, 8) : g.fillRect(x, y + i, 8, 1);
      }
  }],
  carpet: [32, 32, (g, w, h, r) => speckle(g, w, h, r, '#8e8e99', 0.35, 0.85)],
  grass: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#5f9a48', 0.55, 0.75);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = r() < 0.5 ? '#77b857' : '#4a7c36';
      g.fillRect((r() * w) | 0, (r() * h) | 0, 1, 2);
    }
  }],
  soil: [32, 32, (g, w, h, r) => speckle(g, w, h, r, '#5d4a37', 0.6, 0.7)],
  brick: [32, 32, (g, w, h, r) => {
    g.fillStyle = '#c3b7a5';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      const off = (y / 4) % 2 ? 4 : 0;
      for (let x = -8 + off; x < w; x += 8) {
        g.fillStyle = shade('#a5533c', 0.8 + r() * 0.4);
        g.fillRect(x + 1, y + 1, 7, 3);
      }
    }
  }],
  banig: [32, 32, (g) => {
    for (let y = 0; y < 32; y += 2)
      for (let x = 0; x < 32; x += 2) {
        const k = ((x >> 1) + (y >> 1)) % 4;
        g.fillStyle = ['#d8c07e', '#c3a766', '#e0cb8c', '#b2533f'][y % 16 === 0 || x % 16 === 0 ? 3 : k % 3];
        g.fillRect(x, y, 2, 2);
      }
  }],
  water: [64, 64, (g, w, h, r) => {
    speckle(g, w, h, r, '#3e5660', 0.2, 0.3);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(190,215,225,0.35)';
      g.fillRect((r() * w) | 0, (r() * h) | 0, 3 + ((r() * 6) | 0), 1);
    }
  }],
  sky: [256, 128, (g, w, h, r) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#3f86d8');
    grad.addColorStop(0.55, '#8cc4f0');
    grad.addColorStop(1, '#f7dcae');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let c = 0; c < 9; c++) {
      const cx = r() * w;
      const cy = 14 + r() * 60;
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i < 3 ? '#e4eefa' : '#ffffff';
        const bw = 8 + r() * 22;
        g.fillRect((cx + (r() - 0.5) * 30) | 0, (cy + (r() - 0.5) * 8 - (i > 5 ? 5 : 0)) | 0, bw | 0, 4 + ((r() * 4) | 0));
      }
    }
  }],
  bark: [16, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#6b4a30', 0.4, 0.6);
    g.fillStyle = '#4c3320';
    for (let x = 2; x < w; x += 5) g.fillRect(x, 0, 1, h);
  }],
  leaves: [32, 32, (g, w, h, r) => {
    speckle(g, w, h, r, '#4f8a3a', 0.8, 0.9);
    for (let i = 0; i < 50; i++) {
      g.fillStyle = r() < 0.5 ? '#86c25a' : '#356128';
      g.fillRect((r() * w) | 0, (r() * h) | 0, 2, 2);
    }
  }],
};

/** Cached procedural texture by name. */
export function texture(name) {
  let entry = cache.get(name);
  if (entry) return entry;
  const def = DEFS[name] || DEFS.grain;
  const [w, h, draw] = def;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  draw(g, w, h, seeded(hashString(name)));
  entry = canvasTexture(c);
  entry.userData = { w, h };
  cache.set(name, entry);
  return entry;
}

/**
 * Hand-painted style sign with a pixel font.
 * lines: string or array; size in world units is returned by the caller.
 */
export function signTexture(lines, {
  bg = '#efe6cf', fg = '#2a2018', border = '#2a2018', font = 'Silkscreen', size = 16, pad = 8, weight = '400', stripe = null,
} = {}) {
  const list = Array.isArray(lines) ? lines : [lines];
  const measure = makeCanvas(4, 4).getContext('2d');
  const fontFor = (i) => `${weight} ${i === 0 ? size : Math.round(size * 0.75)}px "${font}", monospace`;
  let width = 0;
  let height = pad * 2;
  list.forEach((t, i) => {
    measure.font = fontFor(i);
    width = Math.max(width, measure.measureText(t).width);
    height += (i === 0 ? size : size * 0.75) * 1.25;
  });
  const w = Math.ceil(width + pad * 2);
  const h = Math.ceil(height);
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  if (stripe) {
    g.fillStyle = stripe;
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 4, w, 4);
  }
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let y = pad;
  list.forEach((t, i) => {
    const s = i === 0 ? size : size * 0.75;
    g.font = fontFor(i);
    g.fillStyle = fg;
    g.fillText(t, w / 2, y + (s * 1.25) / 2);
    y += s * 1.25;
  });
  const tex = canvasTexture(c, { repeat: false });
  return { texture: tex, width: w, height: h };
}
