// Procedural 3D pixel-art characters: a rigidly skinned body (one draw call)
// with painted pixel faces, per-character outfits and procedural animation.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { vertexMaterial } from '../world/kit/materials.js';
import { canvasTexture, makeCanvas } from '../world/kit/textures.js';
import { damp, seeded, hashString } from '../core/util.js';

const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];
const PARENT = {
  hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', shL: 'chest', elL: 'shL', shR: 'chest', elR: 'shR',
  thL: 'hips', knL: 'thL', ftL: 'knL', thR: 'hips', knR: 'thR', ftR: 'knR',
};
const REST = {
  root: [0, 0, 0], hips: [0, 0.82, 0], spine: [0, 0.07, 0], chest: [0, 0.21, 0], neck: [0, 0.26, 0], head: [0, 0.05, 0],
  shL: [0.215, 0.17, 0], elL: [0, -0.28, 0], shR: [-0.215, 0.17, 0], elR: [0, -0.28, 0],
  thL: [0.095, -0.02, 0], knL: [0, -0.38, 0], ftL: [0, -0.37, 0], thR: [-0.095, -0.02, 0], knR: [0, -0.38, 0], ftR: [0, -0.37, 0],
};
const WORLD = {};
for (const n of BONES) {
  const p = PARENT[n];
  WORLD[n] = p ? REST[n].map((v, i) => v + WORLD[p][i]) : REST[n];
}

export const HIP_HEIGHT = 0.82;

/* ------------------------------ faces ------------------------------ */

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return `#${c.getHexString()}`;
}

function paintFace(look, variant) {
  const c = makeCanvas(64, 32);
  const g = c.getContext('2d');
  const skin = look.skin;
  g.fillStyle = skin;
  g.fillRect(0, 0, 64, 32);
  g.fillStyle = 'rgba(60,20,10,0.08)';
  g.fillRect(0, 25, 64, 7);
  const hc = look.hairColor || '#1d1612';
  const hair = look.hair || 'short';
  if (hair !== 'bald' && hair !== 'none') {
    g.fillStyle = hc;
    g.fillRect(0, 0, 64, 9);
    g.fillRect(31, 0, 33, hair === 'buzz' ? 17 : 22);
    g.fillRect(0, 0, 4, 17);
    g.fillRect(5, 9, 2, 6);
    g.fillRect(25, 9, 2, 6);
    if (hair === 'sidepart') g.fillRect(8, 9, 12, 2);
    if (hair === 'long' || hair === 'bob' || hair === 'ponytail' || hair === 'bun') {
      g.fillRect(7, 9, 4, 1);
      g.fillRect(21, 9, 4, 1);
    }
    if (hair === 'messy') for (let x = 7; x < 26; x += 3) g.fillRect(x, 9, 2, 1 + (x % 2));
    g.fillStyle = shade(hc, 1.8);
    for (let x = 1; x < 64; x += 5) g.fillRect(x, 3 + (x % 3), 2, 1);
    // hairline shadow — gives the face depth under the fringe
    g.fillStyle = 'rgba(40,20,10,0.22)';
    g.fillRect(4, 9, 24, 1);
  } else if (look.tufts) {
    g.fillStyle = look.tufts;
    g.fillRect(36, 15, 24, 5);
    g.fillRect(0, 14, 3, 5);
    g.fillRect(29, 14, 3, 5);
  }
  const dark = '#1c120e';
  const brow = hair === 'bald' ? '#7a756c' : shade(hc, 1.2);
  const ey = 16;
  g.fillStyle = brow;
  if (look.mood === 'worried') {
    g.fillRect(10, 14, 2, 1);
    g.fillRect(12, 13, 2, 1);
    g.fillRect(18, 13, 2, 1);
    g.fillRect(20, 14, 2, 1);
  } else if (look.mood === 'stern') {
    g.fillRect(10, 13, 2, 1);
    g.fillRect(12, 14, 2, 1);
    g.fillRect(18, 14, 2, 1);
    g.fillRect(20, 13, 2, 1);
  } else {
    g.fillRect(10, 14, 4, 1);
    g.fillRect(18, 14, 4, 1);
  }
  if (variant === 'blink') {
    g.fillStyle = dark;
    g.fillRect(11, ey + 1, 2, 1);
    g.fillRect(19, ey + 1, 2, 1);
  } else {
    // lash line above each eye makes them read at any size
    g.fillStyle = look.uncanny ? '#1a3a5a' : '#2a1c16';
    g.fillRect(10, ey - 1, 3, 1);
    g.fillRect(19, ey - 1, 3, 1);
    g.fillStyle = look.uncanny ? '#ffffff' : '#efe6da';
    g.fillRect(10, ey, 3, 2);
    g.fillRect(19, ey, 3, 2);
    g.fillStyle = look.uncanny ? '#2a5a8a' : dark;
    g.fillRect(12, ey, 1, 2);
    g.fillRect(19, ey, 1, 2);
    g.fillRect(11, ey, 1, 1);
    g.fillRect(20, ey, 1, 1);
    // eye glint
    g.fillStyle = '#ffffff';
    g.fillRect(10, ey, 1, 1);
    g.fillRect(19, ey, 1, 1);
  }
  // nose: a small defined shape instead of a smudge
  g.fillStyle = 'rgba(70,30,20,0.34)';
  g.fillRect(16, 19, 1, 2);
  g.fillRect(15, 20, 1, 1);
  g.fillStyle = 'rgba(255,240,220,0.20)';
  g.fillRect(17, 19, 1, 1);
  if (look.age === 'old' || look.tired) {
    g.fillStyle = 'rgba(60,30,40,0.3)';
    g.fillRect(10, 19, 3, 1);
    g.fillRect(19, 19, 3, 1);
    if (look.age === 'old') {
      g.fillRect(12, 11, 8, 1);
      g.fillRect(9, 21, 1, 2);
      g.fillRect(22, 21, 1, 2);
    }
  }
  if (look.age === 'child' || look.blush) {
    g.fillStyle = 'rgba(220,80,80,0.35)';
    g.fillRect(8, 19, 3, 2);
    g.fillRect(21, 19, 3, 2);
  }
  const lip = look.lips || shade(skin, 0.55);
  if (look.uncanny) {
    g.fillStyle = '#7a1f2a';
    g.fillRect(11, 22, 10, 1);
    g.fillRect(10, 21, 1, 1);
    g.fillRect(21, 21, 1, 1);
    g.fillStyle = '#ffffff';
    g.fillRect(12, 23, 8, 1);
    g.fillStyle = '#7a1f2a';
    g.fillRect(13, 24, 6, 1);
    if (variant === 'talk') g.fillRect(12, 24, 8, 2);
  } else if (variant === 'talk') {
    g.fillStyle = '#3a1512';
    g.fillRect(14, 22, 4, 3);
    g.fillStyle = '#e8e0d4';
    g.fillRect(14, 22, 4, 1);
  } else {
    g.fillStyle = lip;
    g.fillRect(14, 23, 4, 1);
    if (look.mood === 'smile') {
      g.fillRect(13, 22, 1, 1);
      g.fillRect(18, 22, 1, 1);
    }
    if (look.mood === 'worried' || look.mood === 'sad') {
      g.fillRect(13, 24, 1, 1);
      g.fillRect(18, 24, 1, 1);
    }
    // chin shadow grounds the mouth on the face
    g.fillStyle = 'rgba(60,26,16,0.16)';
    g.fillRect(13, 25, 6, 1);
  }
  if (look.mustache) {
    g.fillStyle = look.mustache;
    g.fillRect(12, 21, 8, 1);
    g.fillRect(12, 22, 2, 1);
    g.fillRect(18, 22, 2, 1);
  }
  if (look.beard) {
    g.fillStyle = look.beard;
    g.fillRect(9, 24, 14, 5);
    g.fillRect(11, 29, 10, 1);
  }
  if (look.glasses) {
    g.strokeStyle = look.glasses;
    g.lineWidth = 1;
    g.strokeRect(9.5, 14.5, 5, 4);
    g.strokeRect(17.5, 14.5, 5, 4);
    g.fillStyle = look.glasses;
    g.fillRect(15, 15, 2, 1);
    g.fillRect(4, 15, 5, 1);
    g.fillRect(23, 15, 5, 1);
  }
  if (look.mask) {
    g.fillStyle = look.mask;
    g.fillRect(7, 20, 18, 8);
    g.fillRect(2, 20, 5, 1);
    g.fillRect(25, 20, 5, 1);
  }
  const tex = canvasTexture(c, { repeat: false, mip: false });
  return tex;
}

/* ------------------------------ body ------------------------------- */

const _color = new THREE.Color();

class Skin {
  constructor() {
    this.parts = [];
  }

  add(bone, geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz) geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    const w = WORLD[bone];
    geometry.translate(x + w[0], y + w[1], z + w[2]);
    const n = geometry.attributes.position.count;
    _color.set(color);
    const colors = new Float32Array(n * 3);
    const idx = new Uint16Array(n * 4);
    const wts = new Float32Array(n * 4);
    const bi = BONES.indexOf(bone);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
      idx[i * 4] = bi;
      wts[i * 4] = 1;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
    this.parts.push(geometry);
  }

  box(bone, w, h, d, color, x, y, z, rx, ry, rz) {
    this.add(bone, new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }

  cyl(bone, rt, rb, h, color, x, y, z, { seg = 10, sx = 1, sz = 1, open = false, rx = 0, ry = 0, rz = 0 } = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    g.scale(sx, 1, sz);
    this.add(bone, g, color, x, y, z, rx, ry, rz);
  }

  ball(bone, r, color, x, y, z, { sx = 1, sy = 1, sz = 1, seg = 10, rx = 0, ry = 0, rz = 0, phiStart, phiLength, thetaStart, thetaLength } = {}) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)), phiStart ?? 0, phiLength ?? Math.PI * 2, thetaStart ?? 0, thetaLength ?? Math.PI);
    g.scale(sx, sy, sz);
    this.add(bone, g, color, x, y, z, rx, ry, rz);
  }

  limb(bone, r0, r1, len, color, y = 0) {
    const g = new THREE.CylinderGeometry(r0, r1, len, 8, 1, true);
    this.add(bone, g, color, 0, y - len / 2, 0);
    this.ball(bone, r0, color, 0, y, 0, { seg: 8 });
    this.ball(bone, r1, color, 0, y - len, 0, { seg: 8 });
  }
}

function buildBody(look, rnd) {
  const s = new Skin();
  const skin = look.skin;
  const top = look.top || '#5a6f8f';
  const bottom = look.bottom || '#3b3b46';
  const w = look.build ?? 1;
  const topType = look.topType || 'tee';
  const bottomType = look.bottomType || 'pants';

  // hips and torso
  s.cyl('hips', 0.15 * w, 0.135 * w, 0.16, bottom, 0, 0.0, 0, { sz: 0.72 });
  if (look.belt) s.cyl('hips', 0.152 * w, 0.152 * w, 0.04, look.belt, 0, 0.08, 0, { sz: 0.73 });
  const waist = topType === 'dress' || topType === 'duster' ? top : top;
  s.cyl('spine', 0.145 * w, 0.148 * w, 0.2, waist, 0, 0.08, 0, { sz: 0.68 });
  s.cyl('chest', 0.19 * w, 0.148 * w, 0.3, top, 0, 0.08, 0, { sz: 0.66 });
  s.ball('chest', 0.19 * w, top, 0, 0.215, 0, { sy: 0.42, sz: 0.66 });
  s.cyl('neck', 0.06, 0.065, 0.12, skin, 0, 0.02, 0);

  if (topType === 'polo' || topType === 'barong' || topType === 'uniform' || topType === 'blouse') {
    s.box('chest', 0.07, 0.035, 0.03, look.collar || shade(top, 1.25), 0.055, 0.225, 0.115, 0, 0, 0.45);
    s.box('chest', 0.07, 0.035, 0.03, look.collar || shade(top, 1.25), -0.055, 0.225, 0.115, 0, 0, -0.45);
    for (let i = 0; i < 4; i++) s.box('chest', 0.016, 0.016, 0.01, shade(top, 0.55), 0, 0.14 - i * 0.075, 0.126 * (w > 1 ? w : 1));
  }
  if (topType === 'tee') s.cyl('chest', 0.068, 0.068, 0.02, shade(top, 0.7), 0, 0.262, 0, { open: true });
  if (topType === 'barong') for (const dx of [-0.06, -0.035, 0.035, 0.06]) s.box('chest', 0.008, 0.3, 0.008, shade(top, 0.8), dx, 0.06, 0.124 * w);
  if (topType === 'jersey') {
    s.box('chest', 0.03, 0.3, 0.2, look.accent || '#ffffff', 0.17 * w, 0.05, 0, 0, 0, 0.14);
    s.box('chest', 0.03, 0.3, 0.2, look.accent || '#ffffff', -0.17 * w, 0.05, 0, 0, 0, -0.14);
    s.box('chest', 0.09, 0.1, 0.012, look.accent || '#ffffff', 0, 0.08, 0.125 * w);
  }
  if (topType === 'suit' || topType === 'blazer' || topType === 'labcoat' || topType === 'jacket') {
    const coat = look.coat || top;
    s.cyl('chest', 0.2 * w, 0.16 * w, 0.31, coat, 0, 0.075, -0.008, { sz: 0.68 });
    s.ball('chest', 0.2 * w, coat, 0, 0.215, -0.008, { sy: 0.42, sz: 0.68 });
    s.cyl('spine', 0.156 * w, 0.162 * w, 0.21, coat, 0, 0.07, -0.006, { sz: 0.71 });
    if (topType === 'labcoat') s.cyl('hips', 0.17 * w, 0.2 * w, 0.42, coat, 0, -0.14, -0.01, { sz: 0.72, open: true });
    s.box('chest', 0.085, 0.24, 0.012, look.shirt || '#f1efe8', 0, 0.12, 0.134 * w);
    s.box('chest', 0.045, 0.2, 0.012, shade(coat, 0.75), 0.06, 0.13, 0.138 * w, 0, 0, -0.32);
    s.box('chest', 0.045, 0.2, 0.012, shade(coat, 0.75), -0.06, 0.13, 0.138 * w, 0, 0, 0.32);
  }
  if (look.tie) {
    s.box('chest', 0.036, 0.045, 0.02, look.tie, 0, 0.22, 0.14 * w);
    s.box('chest', 0.05, 0.22, 0.012, look.tie, 0, 0.09, 0.142 * w);
  }
  if (look.lanyard) {
    s.box('chest', 0.012, 0.2, 0.01, look.lanyard, 0.035, 0.15, 0.146 * w, 0, 0, -0.28);
    s.box('chest', 0.012, 0.2, 0.01, look.lanyard, -0.035, 0.15, 0.146 * w, 0, 0, 0.28);
    s.box('chest', 0.075, 0.095, 0.014, '#f2f2f2', 0, 0.02, 0.152 * w);
    s.box('chest', 0.05, 0.03, 0.006, '#2e5d94', 0, 0.045, 0.162 * w);
  }
  if (look.badge) s.box('chest', 0.05, 0.06, 0.012, '#d8b24a', 0.09, 0.12, 0.132 * w);
  if (topType === 'duster' || topType === 'dress') {
    const len = topType === 'dress' ? 0.5 : 0.56;
    s.cyl('hips', 0.155 * w, 0.255 * w, len, top, 0, -len / 2 + 0.07, 0, { sz: 0.75, open: true, seg: 14 });
    if (look.pattern) {
      for (let i = 0; i < 22; i++) {
        const a = rnd() * Math.PI * 2;
        const t = rnd();
        const rad = (0.158 + 0.097 * t) * w;
        s.box('hips', 0.028, 0.028, 0.008, look.pattern, Math.sin(a) * rad, 0.07 - t * len, Math.cos(a) * rad * 0.75, 0, a, 0.7);
      }
      for (let i = 0; i < 8; i++) s.box('chest', 0.026, 0.026, 0.008, look.pattern, (rnd() - 0.5) * 0.24, -0.04 + rnd() * 0.22, 0.126 * w, 0, 0, 0.7);
    }
  }
  if (look.stripes) for (let i = 0; i < 4; i++) s.cyl('chest', (0.157 + i * 0.0105) * w, (0.157 + i * 0.0105) * w, 0.022, look.stripes, 0, -0.03 + i * 0.062, 0, { sz: 0.685, open: true });
  if (bottomType === 'skirt') s.cyl('hips', 0.152 * w, 0.2 * w, 0.4, bottom, 0, -0.13, 0, { sz: 0.75, open: true, seg: 14 });
  // waistband / belt line so the torso and legs read as separate garments
  if (topType !== 'duster' && topType !== 'dress') {
    s.cyl('hips', 0.167 * w, 0.164 * w, 0.055, look.belt || shade(bottom, 0.72), 0, 0.045, 0, { seg: 10 });
  }

  // a real neck so the head never floats on the shoulders
  s.cyl('neck', 0.058, 0.064, 0.16, skin, 0, -0.03, 0, { seg: 8 });

  // arms
  const sleeveLong = ['suit', 'blazer', 'labcoat', 'jacket', 'barong'].includes(topType) || look.longSleeves;
  const sleeveNone = topType === 'sando';
  const armColor = ['suit', 'blazer', 'labcoat', 'jacket'].includes(topType) ? look.coat || top : top;
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    s.ball(`sh${side}`, 0.068 * w, sleeveNone ? skin : armColor, -0.012 * sign, -0.008, 0, { seg: 8 });
    if (sleeveLong) {
      s.limb(`sh${side}`, 0.06 * w, 0.05, 0.28, armColor);
      s.limb(`el${side}`, 0.05, 0.042, 0.22, armColor);
      // cuff at the wrist
      s.cyl(`el${side}`, 0.053, 0.046, 0.03, shade(armColor, 0.7), 0, -0.2, 0, { seg: 8 });
    } else {
      s.limb(`sh${side}`, 0.052 * w, 0.042, 0.28, skin);
      if (!sleeveNone) {
        s.cyl(`sh${side}`, 0.064 * w, 0.056 * w, 0.14, armColor, 0, -0.07, 0, { seg: 8 });
        // cuff ring at the sleeve hem
        s.cyl(`sh${side}`, 0.066 * w, 0.059 * w, 0.028, shade(armColor, 0.7), 0, -0.135, 0, { seg: 8 });
      }
      s.limb(`el${side}`, 0.043, 0.033, 0.22, skin);
    }
    s.ball(`el${side}`, 0.048, look.gloves || skin, 0, -0.265, 0.005, { sy: 1.2, sz: 0.85, seg: 8 });
  }

  // legs and feet
  const shortLegs = bottomType === 'shorts' || bottomType === 'skirt' || topType === 'duster' || topType === 'dress';
  for (const side of ['L', 'R']) {
    const legColor = shortLegs ? skin : bottom;
    s.limb(`th${side}`, 0.082 * w, 0.062, 0.38, legColor);
    if (bottomType === 'shorts' && topType !== 'duster' && topType !== 'dress') s.cyl(`th${side}`, 0.092 * w, 0.078 * w, 0.27, bottom, 0, -0.11, 0, { seg: 8 });
    s.limb(`kn${side}`, 0.06, 0.042, 0.36, legColor);
    const shoe = look.shoes || 'shoes';
    if (shoe === 'slippers') {
      s.box(`ft${side}`, 0.105, 0.028, 0.23, look.shoeColor || '#2f5fa8', 0, -0.045, 0.05);
      s.box(`ft${side}`, 0.085, 0.045, 0.19, skin, 0, -0.012, 0.045);
      s.box(`ft${side}`, 0.09, 0.012, 0.02, look.shoeColor || '#2f5fa8', 0, 0.015, 0.09);
    } else if (shoe === 'bare') {
      s.box(`ft${side}`, 0.095, 0.06, 0.2, skin, 0, -0.025, 0.045);
    } else {
      s.box(`ft${side}`, 0.11, 0.075, 0.22, look.shoeColor || '#2b2320', 0, -0.022, 0.048);
      s.box(`ft${side}`, 0.115, 0.022, 0.23, shade(look.shoeColor || '#2b2320', 0.6), 0, -0.055, 0.048);
    }
  }

  buildHead(s, look, rnd);
  buildAccessories(s, look);

  const merged = mergeGeometries(s.parts);
  s.parts.forEach((p) => p.dispose());
  return merged;
}

function buildHead(s, look) {
  const hc = look.hairColor || '#1d1612';
  const hair = look.hair || 'short';
  const skin = look.skin;
  for (const x of [-0.168, 0.168]) s.ball('head', 0.038, skin, x, 0.13, 0, { sx: 0.6, seg: 6 });
  const cap = (color, r = 0.182, theta = 0.44, tilt = -0.3, y = 0.145) => s.ball('head', r, color, 0, y, -0.004, { thetaLength: Math.PI * theta, seg: 14, rx: tilt, sy: 1.06 });
  const back = (color, r, t0, t1) => s.ball('head', r, color, 0, 0.14, -0.008, { phiStart: Math.PI * 0.9, phiLength: Math.PI * 1.2, thetaStart: Math.PI * t0, thetaLength: Math.PI * (t1 - t0), seg: 14 });
  switch (hair) {
    case 'short':
      cap(hc);
      back(hc, 0.178, 0.25, 0.6);
      break;
    case 'messy':
      cap(hc, 0.185, 0.46);
      back(hc, 0.18, 0.25, 0.62);
      for (let i = 0; i < 7; i++) s.cyl('head', 0.005, 0.04, 0.09, hc, -0.12 + i * 0.04, 0.31 + (i % 2) * 0.012, 0.02 - (i % 3) * 0.04, { seg: 5, rz: (i - 3) * -0.2, rx: -0.25 });
      break;
    case 'sidepart':
      cap(hc, 0.186, 0.42, -0.34);
      back(hc, 0.178, 0.25, 0.58);
      s.ball('head', 0.09, hc, 0.06, 0.29, 0.07, { sx: 1.3, sy: 0.55, seg: 8, rz: -0.25 });
      break;
    case 'slick':
      cap(hc, 0.183, 0.4, -0.6);
      back(hc, 0.18, 0.25, 0.62);
      break;
    case 'buzz':
      cap(hc, 0.172, 0.42);
      break;
    case 'long':
      cap(hc, 0.186, 0.48);
      back(hc, 0.19, 0.2, 0.74);
      s.cyl('head', 0.16, 0.12, 0.3, hc, 0, -0.02, -0.08, { sz: 0.55, seg: 10 });
      break;
    case 'bob':
      cap(hc, 0.188, 0.48);
      back(hc, 0.2, 0.25, 0.72);
      break;
    case 'ponytail':
      cap(hc, 0.184, 0.46);
      back(hc, 0.178, 0.25, 0.64);
      s.ball('head', 0.05, look.tieColor || '#c0392b', 0, 0.19, -0.19);
      s.cyl('head', 0.055, 0.018, 0.28, hc, 0, 0.07, -0.26, { rx: 0.45, seg: 8 });
      break;
    case 'bun':
      cap(hc, 0.183, 0.46);
      back(hc, 0.178, 0.25, 0.66);
      s.ball('head', 0.085, hc, 0, 0.27, -0.14);
      break;
    default:
      break;
  }
}

function buildAccessories(s, look) {
  const acc = new Set(look.acc || []);
  const col = look.accColor || '#c0392b';
  if (acc.has('cap')) {
    s.ball('head', 0.192, col, 0, 0.19, -0.005, { thetaLength: Math.PI * 0.45, seg: 14 });
    s.box('head', 0.19, 0.022, 0.13, col, 0, 0.215, 0.2, 0.12);
  }
  if (acc.has('hardhat')) {
    s.ball('head', 0.2, '#e8b923', 0, 0.2, 0, { thetaLength: Math.PI * 0.5, seg: 14 });
    s.cyl('head', 0.23, 0.23, 0.022, '#d4a514', 0, 0.2, 0, { seg: 16 });
  }
  if (acc.has('salakot')) {
    s.cyl('head', 0.02, 0.36, 0.16, '#b89a62', 0, 0.35, 0, { seg: 18 });
    s.ball('head', 0.035, '#6d5436', 0, 0.44, 0);
  }
  if (acc.has('bandana')) {
    s.ball('head', 0.19, col, 0, 0.165, -0.008, { thetaLength: Math.PI * 0.42, rx: -0.45, seg: 14 });
    s.box('head', 0.07, 0.12, 0.02, col, 0.03, 0.1, -0.19, 0.3, 0, 0.3);
  }
  if (acc.has('headband')) s.cyl('head', 0.186, 0.186, 0.03, col, 0, 0.23, -0.01, { open: true, rx: -0.25, seg: 16 });
  if (acc.has('earrings')) for (const x of [-0.18, 0.18]) s.ball('head', 0.018, '#f1d26a', x, 0.08, 0.01, { seg: 6 });
  if (acc.has('necklace')) for (let i = -4; i <= 4; i++) s.ball('chest', 0.012, '#f1d26a', i * 0.018, 0.23 - (16 - i * i) * 0.004, 0.128, { seg: 5 });
  if (acc.has('backpack')) {
    s.box('chest', 0.25, 0.3, 0.13, look.bagColor || '#6a5a3c', 0, 0.02, -0.19);
    s.box('chest', 0.19, 0.11, 0.04, shade(look.bagColor || '#6a5a3c', 0.75), 0, -0.04, -0.27);
    for (const x of [-0.11, 0.11]) s.box('chest', 0.035, 0.32, 0.02, shade(look.bagColor || '#6a5a3c', 0.6), x, 0.08, 0.13);
  }
  if (acc.has('towel')) {
    s.box('chest', 0.085, 0.24, 0.022, '#e9e6de', 0.11, 0.12, 0.138);
    s.box('chest', 0.085, 0.03, 0.25, '#e9e6de', 0.11, 0.258, 0.01);
    s.box('chest', 0.085, 0.016, 0.026, '#4a7fc0', 0.11, 0.02, 0.14);
  }
  if (acc.has('apron')) {
    s.box('hips', 0.25, 0.36, 0.015, look.apronColor || '#4f7a68', 0, -0.11, 0.17);
    s.box('spine', 0.17, 0.2, 0.015, look.apronColor || '#4f7a68', 0, 0.09, 0.118);
    s.box('hips', 0.09, 0.07, 0.01, shade(look.apronColor || '#4f7a68', 0.7), 0.05, -0.09, 0.182);
  }
  if (acc.has('watch')) s.cyl('elL', 0.042, 0.042, 0.035, '#c9b06a', 0, -0.2, 0);
  if (acc.has('tahoPole')) {
    s.cyl('chest', 0.018, 0.018, 1.25, '#8a6a42', 0, 0.3, -0.02, { rz: Math.PI / 2, seg: 6 });
    for (const x of [-0.58, 0.58]) {
      s.box('chest', 0.008, 0.36, 0.008, '#555555', x, 0.11, -0.02);
      s.cyl('chest', 0.13, 0.11, 0.3, '#c9ced3', x, -0.2, -0.02, { seg: 12 });
      s.cyl('chest', 0.135, 0.135, 0.03, '#8d949b', x, -0.04, -0.02, { seg: 12 });
    }
  }
  if (acc.has('cane')) {
    s.cyl('elR', 0.015, 0.012, 0.66, '#6b4a2f', 0, -0.56, 0.08, { seg: 6, rx: -0.12 });
    s.ball('elR', 0.035, look.caneTop || '#6b4a2f', 0, -0.25, 0.04, { seg: 6 });
  }
  if (acc.has('basket')) {
    s.cyl('elL', 0.14, 0.1, 0.14, '#a27b45', 0, -0.38, 0.06, { seg: 12 });
    s.cyl('elL', 0.008, 0.008, 0.2, '#8a6436', 0, -0.29, 0.06, { rz: Math.PI / 2, seg: 4 });
  }
  if (acc.has('folder')) s.box('elL', 0.03, 0.22, 0.17, '#d9b56a', 0.035, -0.19, 0.05, -0.2);
  if (acc.has('clipboard')) {
    s.box('elL', 0.02, 0.24, 0.17, '#8a6a42', 0.045, -0.18, 0.06, -0.3);
    s.box('elL', 0.004, 0.2, 0.14, '#f4f1e8', 0.058, -0.18, 0.062, -0.3);
  }
  if (acc.has('broom')) {
    s.cyl('elR', 0.014, 0.014, 0.9, '#8a6a42', 0, -0.45, 0.12, { seg: 6, rx: -0.35 });
    s.cyl('elR', 0.02, 0.09, 0.25, '#c7a24e', 0, -0.93, 0.29, { seg: 8, rx: -0.35 });
  }
}

/* ----------------------------- animation --------------------------- */

const ZERO = [0, 0, 0];

function emptyPose() {
  const p = { hipY: 0, lean: 0, lift: 0 };
  for (const b of BONES) p[b] = [0, 0, 0];
  return p;
}

const POSES = {
  idle(p, t, c) {
    const br = Math.sin(t * 1.7 + c.seed);
    p.chest[0] = br * 0.02;
    p.head[1] = Math.sin(t * 0.43 + c.seed * 2) * 0.22;
    p.head[0] = Math.sin(t * 0.61 + c.seed) * 0.05;
    p.shL[2] = 0.09 + br * 0.012;
    p.shR[2] = -0.09 - br * 0.012;
    p.elL[0] = -0.1;
    p.elR[0] = -0.1;
    p.thL[2] = 0.035;
    p.thR[2] = -0.035;
    p.hipY = br * 0.004;
  },
  walk(p, t, c) {
    const ph = c.phase;
    const s = Math.sin(ph);
    const co = Math.cos(ph);
    p.thL[0] = -s * 0.56;
    p.thR[0] = s * 0.56;
    p.knL[0] = Math.max(0, co) * 0.85 + 0.06;
    p.knR[0] = Math.max(0, -co) * 0.85 + 0.06;
    p.ftL[0] = -(p.thL[0] + p.knL[0]) * 0.45;
    p.ftR[0] = -(p.thR[0] + p.knR[0]) * 0.45;
    p.shL[0] = s * 0.45;
    p.shR[0] = -s * 0.45;
    p.shL[2] = 0.08;
    p.shR[2] = -0.08;
    p.elL[0] = -0.28 - Math.max(0, -s) * 0.3;
    p.elR[0] = -0.28 - Math.max(0, s) * 0.3;
    p.chest[1] = s * 0.1;
    p.hips[1] = -s * 0.07;
    p.chest[0] = 0.04;
    p.hipY = Math.abs(co) * 0.035 - 0.02;
  },
  run(p, t, c) {
    const ph = c.phase;
    const s = Math.sin(ph);
    const co = Math.cos(ph);
    p.thL[0] = -s * 0.95 - 0.15;
    p.thR[0] = s * 0.95 - 0.15;
    p.knL[0] = Math.max(0, co) * 1.5 + 0.25;
    p.knR[0] = Math.max(0, -co) * 1.5 + 0.25;
    p.ftL[0] = 0.15;
    p.ftR[0] = 0.15;
    p.shL[0] = s * 0.95;
    p.shR[0] = -s * 0.95;
    p.shL[2] = 0.12;
    p.shR[2] = -0.12;
    p.elL[0] = -1.4;
    p.elR[0] = -1.4;
    p.spine[0] = 0.18;
    p.chest[1] = s * 0.16;
    p.head[0] = -0.1;
    p.hipY = Math.abs(co) * 0.07 - 0.045;
  },
  stairs(p, t, c) {
    const ph = c.phase;
    const s = Math.sin(ph);
    const co = Math.cos(ph);
    p.thL[0] = -Math.max(-0.15, s) * 0.95;
    p.thR[0] = -Math.max(-0.15, -s) * 0.95;
    p.knL[0] = Math.max(0, s) * 1.05 + 0.15 + Math.max(0, co) * 0.3;
    p.knR[0] = Math.max(0, -s) * 1.05 + 0.15 + Math.max(0, -co) * 0.3;
    p.shL[0] = s * 0.35;
    p.shR[0] = -s * 0.35;
    p.elL[0] = -0.45;
    p.elR[0] = -0.45;
    p.spine[0] = 0.2 + c.strain * 0.25;
    p.head[0] = 0.12 + c.strain * 0.1;
    p.hipY = Math.abs(co) * 0.05 - 0.05;
  },
  climb(p, t, c) {
    const s = Math.sin(c.phase);
    p.shL[0] = -2.55 + s * 0.45;
    p.shR[0] = -2.55 - s * 0.45;
    p.shL[2] = 0.18;
    p.shR[2] = -0.18;
    p.elL[0] = -0.5 - Math.max(0, s) * 0.5;
    p.elR[0] = -0.5 - Math.max(0, -s) * 0.5;
    p.thL[0] = -0.7 - s * 0.5;
    p.thR[0] = -0.7 + s * 0.5;
    p.knL[0] = 1.1 + s * 0.55;
    p.knR[0] = 1.1 - s * 0.55;
    p.head[0] = -0.25;
  },
  crouch(p, t, c) {
    const br = Math.sin(t * 2.4 + c.seed);
    const s = Math.sin(c.phase) * Math.min(1, c.speed);
    p.hipY = -0.3 + br * 0.005;
    p.thL[0] = -1.15 - s * 0.4;
    p.thR[0] = -1.15 + s * 0.4;
    p.knL[0] = 1.85 + Math.max(0, Math.cos(c.phase)) * 0.3 * Math.min(1, c.speed);
    p.knR[0] = 1.85 + Math.max(0, -Math.cos(c.phase)) * 0.3 * Math.min(1, c.speed);
    p.ftL[0] = -0.65;
    p.ftR[0] = -0.65;
    p.spine[0] = 0.42;
    p.head[0] = -0.3;
    p.shL[0] = -0.45 + s * 0.3;
    p.shR[0] = -0.45 - s * 0.3;
    p.elL[0] = -0.7;
    p.elR[0] = -0.7;
    p.shL[2] = 0.15;
    p.shR[2] = -0.15;
  },
  jump(p) {
    p.thL[0] = -0.85;
    p.knL[0] = 1.25;
    p.thR[0] = -0.15;
    p.knR[0] = 0.7;
    p.shL[0] = -1.35;
    p.shR[0] = 0.4;
    p.elL[0] = -0.7;
    p.elR[0] = -0.5;
    p.spine[0] = 0.1;
  },
  fall(p, t) {
    const s = Math.sin(t * 14);
    p.shL[2] = 2.1 + s * 0.3;
    p.shR[2] = -2.1 + s * 0.3;
    p.elL[0] = -0.4;
    p.elR[0] = -0.4;
    p.thL[0] = -0.4 + s * 0.35;
    p.thR[0] = -0.4 - s * 0.35;
    p.knL[0] = 0.8;
    p.knR[0] = 0.8;
    p.head[0] = -0.2;
  },
  land(p) {
    p.hipY = -0.16;
    p.thL[0] = -0.7;
    p.thR[0] = -0.7;
    p.knL[0] = 1.2;
    p.knR[0] = 1.2;
    p.ftL[0] = -0.5;
    p.ftR[0] = -0.5;
    p.spine[0] = 0.3;
    p.shL[2] = 0.4;
    p.shR[2] = -0.4;
  },
  sit(p, t, c) {
    const br = Math.sin(t * 1.5 + c.seed);
    p.hipY = -0.33;
    p.thL[0] = -1.5;
    p.thR[0] = -1.5;
    p.knL[0] = 1.5;
    p.knR[0] = 1.5;
    p.thL[2] = 0.07;
    p.thR[2] = -0.07;
    p.spine[0] = 0.05 + br * 0.015;
    p.shL[0] = -0.4;
    p.shR[0] = -0.4;
    p.elL[0] = -0.75;
    p.elR[0] = -0.75;
    p.head[1] = Math.sin(t * 0.5 + c.seed) * 0.25;
  },
  sitType(p, t, c) {
    POSES.sit(p, t, c);
    p.spine[0] = 0.22;
    p.head[0] = 0.2;
    p.head[1] = 0;
    p.shL[0] = -0.55;
    p.shR[0] = -0.55;
    p.elL[0] = -1.15 + Math.sin(t * 11) * 0.09;
    p.elR[0] = -1.15 + Math.sin(t * 13 + 2) * 0.09;
  },
  talk(p, t, c) {
    POSES.idle(p, t, c);
    p.head[1] = Math.sin(t * 0.9) * 0.08;
    p.head[0] = Math.sin(t * 3.1) * 0.07;
    p.shR[0] = -0.45 + Math.sin(t * 2.3) * 0.22;
    p.shR[2] = -0.2;
    p.elR[0] = -1.05 + Math.sin(t * 3.4) * 0.25;
    p.chest[1] = Math.sin(t * 1.3) * 0.05;
  },
  sweep(p, t) {
    const s = Math.sin(t * 2.6);
    p.spine[0] = 0.35;
    p.chest[1] = s * 0.35;
    p.shR[0] = -0.6 + s * 0.3;
    p.shL[0] = -0.85 + s * 0.25;
    p.shL[2] = -0.35;
    p.elR[0] = -0.5;
    p.elL[0] = -0.9;
    p.head[0] = 0.25;
  },
  work(p, t) {
    const s = Math.sin(t * 3.2);
    p.spine[0] = 0.3;
    p.shL[0] = -0.85 + s * 0.3;
    p.shR[0] = -0.85 - s * 0.3;
    p.elL[0] = -0.85 - s * 0.2;
    p.elR[0] = -0.85 + s * 0.2;
    p.head[0] = 0.28;
  },
  wash(p, t) {
    POSES.crouch(p, t, { seed: 0, phase: 0, speed: 0 });
    const s = Math.sin(t * 7);
    p.shL[0] = -0.95 + s * 0.16;
    p.shR[0] = -0.95 - s * 0.16;
    p.elL[0] = -0.55;
    p.elR[0] = -0.55;
    p.head[0] = 0.1;
  },
  cower(p, t) {
    POSES.crouch(p, t, { seed: 0, phase: 0, speed: 0 });
    const s = Math.sin(t * 17) * 0.02;
    p.hipY = -0.42;
    p.shL[0] = -2.3 + s;
    p.shR[0] = -2.3 - s;
    p.elL[0] = -1.7;
    p.elR[0] = -1.7;
    p.head[0] = 0.4;
  },
  push(p, t) {
    p.spine[0] = 0.35;
    p.shL[0] = -1.55;
    p.shR[0] = -1.55;
    p.elL[0] = -0.3 + Math.sin(t * 6) * 0.15;
    p.elR[0] = -0.3 + Math.sin(t * 6) * 0.15;
    p.thL[0] = -0.5;
    p.knL[0] = 0.6;
    p.thR[0] = 0.3;
    p.knR[0] = 0.15;
    p.hipY = -0.08;
  },
  wave(p, t, c) {
    POSES.idle(p, t, c);
    p.shR[2] = -2.55;
    p.elR[2] = -0.35 + Math.sin(t * 7) * 0.4;
    p.head[1] = 0;
  },
  lookUp(p, t, c) {
    POSES.idle(p, t, c);
    p.head[0] = -0.55;
    p.head[1] = 0;
    p.neck[0] = -0.15;
  },
  down(p, t) {
    p.hipY = -0.7;
    p.hips[0] = -1.5;
    p.head[1] = 0.5;
    p.shL[2] = 0.9;
    p.shR[2] = -0.6;
    p.thL[0] = -0.1;
    p.thR[0] = 0.15;
    p.knR[0] = 0.5;
    p.chest[0] = Math.sin(t * 1.3) * 0.015;
  },
  hold(p, t, c) {
    POSES.idle(p, t, c);
    p.shL[0] = -0.55;
    p.shR[0] = -0.55;
    p.elL[0] = -1.3;
    p.elR[0] = -1.3;
  },
  flashlight(p, t, c) {
    p.shR[0] = -1.3 + Math.sin(t * 1.3) * 0.03;
    p.elR[0] = -0.22;
    p.shR[2] = -0.06;
  },
};

const FAST = new Set(['walk', 'run', 'stairs', 'climb', 'sweep', 'work', 'wash', 'sitType', 'fall']);

const blob = (() => {
  let geo;
  let material;
  return () => {
    if (!geo) {
      const c = makeCanvas(32, 32);
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(16, 16, 2, 16, 16, 16);
      grad.addColorStop(0, 'rgba(0,0,0,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      geo = new THREE.PlaneGeometry(0.85, 0.6);
      geo.rotateX(-Math.PI / 2);
      material = new THREE.MeshBasicMaterial({ map: canvasTexture(c, { repeat: false }), transparent: true, depthWrite: false });
    }
    const m = new THREE.Mesh(geo, material);
    m.position.y = 0.012;
    m.renderOrder = 1;
    return m;
  };
})();

export class Character {
  /** @param {object} look appearance description (see data/characters.js) */
  constructor(look) {
    this.look = look;
    const rnd = seeded(hashString(look.id || JSON.stringify(look)));
    this.seed = rnd() * 20;
    this.group = new THREE.Group();
    this.group.name = look.id || 'character';
    this.body = new THREE.Group();
    this.group.add(this.body);

    const geometry = buildBody(look, rnd);
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    this.mesh = new THREE.SkinnedMesh(geometry, vertexMaterial());
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.bones = {};
    const list = BONES.map((n) => {
      const bone = new THREE.Bone();
      bone.name = n;
      bone.position.set(...REST[n]);
      this.bones[n] = bone;
      return bone;
    });
    for (const n of BONES) if (PARENT[n]) this.bones[PARENT[n]].add(this.bones[n]);
    this.mesh.add(this.bones.root);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(list));
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    this.body.add(this.mesh);

    this.faces = {
      open: paintFace(look, 'open'),
      blink: paintFace(look, 'blink'),
      talk: paintFace(look, 'talk'),
    };
    this.headMaterial = new THREE.MeshLambertMaterial({ map: this.faces.open });
    const headGeo = new THREE.SphereGeometry(0.17, 18, 13);
    headGeo.scale(1, 1.05, 0.97);
    this.head = new THREE.Mesh(headGeo, this.headMaterial);
    this.head.position.set(0, 0.14, 0);
    this.head.castShadow = true;
    this.bones.head.add(this.head);
    this.bones.head.scale.setScalar(look.headScale ?? 1.06);

    this.shadow = blob();
    this.group.add(this.shadow);

    const scale = look.scale ?? 1;
    this.body.scale.setScalar(scale);
    this.shadow.scale.setScalar(scale);
    this.height = 1.76 * scale;

    this.pose = 'idle';
    this.overlay = null;
    this.speed = 0;
    this.phase = rnd() * 6;
    this.strain = 0;
    this.time = rnd() * 10;
    this.facing = 1;
    this.yaw = this.yawFor(1);
    this.body.rotation.y = this.yaw;
    this.talking = false;
    this.blinkT = 1 + rnd() * 4;
    this.target = emptyPose();
    this.onStep = null;
  }

  yawFor(facing) {
    if (facing === 'front') return 0;
    if (facing === 'back') return Math.PI;
    return facing > 0 ? 1.05 : -1.05;
  }

  setPose(pose) {
    this.pose = pose;
  }

  update(dt, { snap = false } = {}) {
    this.time += dt;
    const stride = this.pose === 'run' ? 2.6 : this.pose === 'stairs' ? 1.5 : this.pose === 'climb' ? 1.1 : this.pose === 'crouch' ? 1.1 : 1.55;
    const prev = this.phase;
    if (this.speed > 0.05) {
      this.phase += (dt * this.speed * Math.PI * 2) / (stride * (this.look.scale ?? 1));
      if (this.onStep && Math.floor(this.phase / Math.PI) !== Math.floor(prev / Math.PI) && this.pose !== 'idle') this.onStep(this.pose);
    }
    const t = this.target;
    t.hipY = 0;
    for (const b of BONES) {
      t[b][0] = 0;
      t[b][1] = 0;
      t[b][2] = 0;
    }
    (POSES[this.pose] || POSES.idle)(t, this.time, this);
    if (this.overlay && POSES[this.overlay]) POSES[this.overlay](t, this.time, this);
    if (this.look.stoop) {
      t.spine[0] += this.look.stoop;
      t.head[0] -= this.look.stoop * 0.8;
    }
    const k = snap ? 1000 : FAST.has(this.pose) ? 24 : 11;
    for (const b of BONES) {
      const r = this.bones[b].rotation;
      const goal = t[b] || ZERO;
      r.x = damp(r.x, goal[0], k, dt);
      r.y = damp(r.y, goal[1], k, dt);
      r.z = damp(r.z, goal[2], k, dt);
    }
    this.bones.hips.position.y = damp(this.bones.hips.position.y, HIP_HEIGHT + t.hipY, k, dt);

    let goalYaw = this.pose === 'climb' ? Math.PI : this.yawFor(this.facing);
    let diff = goalYaw - this.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.yaw += diff * (snap ? 1 : 1 - Math.exp(-12 * dt));
    this.body.rotation.y = this.yaw;

    this.blinkT -= dt;
    let face = 'open';
    if (this.blinkT < 0.13 && !this.look.uncanny) face = 'blink';
    if (this.blinkT < 0) this.blinkT = 2 + ((this.seed * 7 + this.time) % 3.5);
    if (this.talking && Math.sin(this.time * 17) + Math.sin(this.time * 11.3) > 0.2) face = 'talk';
    if (this.headMaterial.map !== this.faces[face]) this.headMaterial.map = this.faces[face];
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.headMaterial.dispose();
    this.head.geometry.dispose();
    Object.values(this.faces).forEach((t) => t.dispose());
    this.group.removeFromParent();
  }
}
