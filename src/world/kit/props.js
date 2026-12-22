// Reusable Filipino street, home, office and estate props built from primitives.

import * as THREE from 'three';
import { mat, glow, gloss, additive } from './materials.js';
import { Builder } from './Builder.js';
import { seeded } from '../../core/util.js';

const dark = () => mat('grain', '#141a1f');
const metal = () => mat('metal', '#7d8287');
const rust = () => mat('rust', '#b08a74');
const wood = () => mat('wood', '#ffffff');
const woodDark = () => mat('wood', '#8a6a52');

/* ------------------------------------------------------------ architecture */

export function windowUnit(b, x, y, z, w, h, { lit = false, grill = true, frame = '#d8d2c4', litColor = '#ffd595', curtain = null } = {}) {
  const f = mat('painted_clean', frame);
  b.box(x, y, z, w + 0.14, h + 0.14, 0.06, f, { shadow: false });
  b.box(x, y, z + 0.035, w, h, 0.02, lit ? glow(litColor, 0.95) : dark(), { shadow: false });
  if (curtain) b.box(x - w * 0.25, y + 0.02, z + 0.05, w * 0.45, h * 0.96, 0.01, mat('grain', curtain), { shadow: false });
  b.box(x, y, z + 0.06, 0.04, h, 0.02, f, { shadow: false });
  b.box(x, y - h / 2 - 0.1, z + 0.08, w + 0.24, 0.08, 0.14, f, { shadow: false });
  if (grill) {
    const g = rust();
    for (let i = -w / 2 + 0.14; i < w / 2; i += 0.22) b.box(x + i, y, z + 0.11, 0.025, h + 0.06, 0.025, g, { shadow: false });
    for (let j = -h / 2 + 0.1; j <= h / 2; j += h / 2 - 0.1) b.box(x, y + j, z + 0.11, w + 0.06, 0.025, 0.025, g, { shadow: false });
  }
}

export function doorPanel(b, x, y, z, { w = 1.1, h = 2.2, color = '#6f4a33', frame = '#cfc6b3', knob = true } = {}) {
  b.box(x, y + h / 2 + 0.04, z, w + 0.18, h + 0.1, 0.08, mat('painted_clean', frame), { shadow: false });
  b.box(x, y + h / 2, z + 0.05, w, h, 0.04, mat('wood', color), { shadow: false });
  b.box(x, y + h * 0.72, z + 0.08, w * 0.7, h * 0.3, 0.02, mat('wood', '#c49a76'), { shadow: false });
  b.box(x, y + h * 0.3, z + 0.08, w * 0.7, h * 0.3, 0.02, mat('wood', '#c49a76'), { shadow: false });
  if (knob) b.sphere(x + w * 0.35, y + 1.0, z + 0.12, 0.06, mat('metal', '#d0b97a'), { shadow: false });
}

export function yeroRoof(b, x0, x1, y, z0, z1, { color = '#c8c8c8', tilt = 0.12, overhang = 0.35 } = {}) {
  const w = x1 - x0 + overhang * 2;
  const d = z1 - z0 + overhang * 2;
  b.box((x0 + x1) / 2, y + 0.12 + Math.sin(tilt) * d * 0.25, (z0 + z1) / 2, w, 0.08, d / Math.cos(tilt), mat('yero', color), { rx: tilt });
  // rocks and an old tyre weighing the sheets down, as on many rooftops
  const rnd = seeded(Math.round(x0 * 13 + y * 7));
  for (let i = 0; i < 3; i++)
    b.box(x0 + rnd() * (x1 - x0), y + 0.32 + rnd() * 0.1, z0 + 0.3 + rnd() * (z1 - z0 - 0.6), 0.25, 0.18, 0.22, mat('concrete', '#8c887f'), { ry: rnd() * 3 });
}

/** A solid (non-enterable) building with windows. Front face at z. */
export function facade(b, {
  x0, x1, y, z = -3, h = 6, depth = 3, wall = mat('painted', '#a9a49a'), trim = '#d4cdbd', floors = 2,
  lit = 0.2, roof = 'flat', door = true, seed = 1, grill = true, litColor = '#ffd595', awning = null,
}) {
  const rnd = seeded(seed * 97 + Math.round(x0));
  const w = x1 - x0;
  b.block(x0, x1, y, y + h, z - depth, z, wall);
  const floorH = h / floors;
  const count = Math.max(1, Math.floor((w - 0.6) / 1.9));
  const gap = w / count;
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < count; i++) {
      const wx = x0 + gap * (i + 0.5);
      if (f === 0 && door && i === Math.floor(count / 2)) {
        doorPanel(b, wx, y, z + 0.02, { color: rnd() < 0.5 ? '#6f4a33' : '#3f5d57' });
        continue;
      }
      windowUnit(b, wx, y + floorH * f + floorH * 0.55, z + 0.02, Math.min(1.1, gap * 0.6), Math.min(1.15, floorH * 0.45), {
        lit: rnd() < lit, grill: grill && rnd() < 0.8, frame: trim, litColor,
        curtain: rnd() < 0.3 ? ['#7d4f50', '#4f6b7d', '#8a7d4f'][Math.floor(rnd() * 3)] : null,
      });
    }
    if (f > 0) b.box((x0 + x1) / 2, y + floorH * f, z + 0.08, w + 0.1, 0.16, 0.25, mat('painted_clean', trim), { shadow: false });
  }
  if (roof === 'yero') yeroRoof(b, x0, x1, y + h, z - depth, z);
  else {
    b.block(x0 - 0.1, x1 + 0.1, y + h, y + h + 0.3, z - depth - 0.1, z + 0.1, mat('concrete', '#8d8a82'));
    // unfinished rebar on top: "may second floor pa balang araw"
    for (let i = 0; i < 4; i++) b.box(x0 + 0.3 + rnd() * (w - 0.6), y + h + 0.7, z - 0.3 - rnd(), 0.05, 0.8, 0.05, rust(), { rz: (rnd() - 0.5) * 0.3 });
  }
  if (awning) {
    b.box((x0 + x1) / 2, y + 2.75, z + 0.5, w - 0.4, 0.06, 1.1, mat('yero', awning), { rx: 0.18 });
  }
  if (rnd() < 0.6) b.box(x0 + 0.6, y + floorH * 1.3, z + 0.18, 0.7, 0.45, 0.35, metal(), { shadow: false });
  b.box(x1 - 0.2, y + h / 2, z + 0.08, 0.08, h, 0.08, rust(), { shadow: false });
}

/**
 * An enterable room: interior shell plus a front facade that fades when the
 * player is inside. Returns the facade record for World to manage.
 */
export function room(world, b, {
  id, x0, x1, y, zFront = -2.2, zBack = -7, h = 3.6, floor = mat('tile', '#b8b2a5'), wall = mat('painted', '#b9b1a1'),
  ceiling = mat('concrete', '#6e6b64'), doorX, facadeWall = mat('painted', '#9e988c'), facadeExtra = null, facadeHeight = h,
  windowsAt = [], doorColor = '#6f4a33', open = false,
}) {
  b.block(x0, x1, y - 0.02, y + 0.02, zBack, zFront, floor, { shadow: false });
  b.block(x0, x1, y, y + h, zBack - 0.3, zBack, wall);
  b.block(x0 - 0.3, x0, y, y + h, zBack, zFront, wall);
  b.block(x1, x1 + 0.3, y, y + h, zBack, zFront, wall);
  b.block(x0 - 0.3, x1 + 0.3, y + h, y + h + 0.2, zBack - 0.3, zFront, ceiling);
  b.block(x0, x1, y, y + 0.14, zBack, zBack + 0.04, mat('wood', '#8a6a52'), { shadow: false });
  // interior walls only block the inside lane
  b.solid(x0 - 0.5, x0 + 0.05, y, y + h, zBack - 0.3, zFront - 0.3);
  b.solid(x1 - 0.05, x1 + 0.5, y, y + h, zBack - 0.3, zFront - 0.3);

  const group = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const fb = new Builder(group, data);
  if (!open) {
    const dw = 1.25;
    const fz0 = zFront - 0.14;
    fb.block(x0 - 0.3, doorX - dw / 2, y, y + facadeHeight, fz0, zFront, facadeWall);
    fb.block(doorX + dw / 2, x1 + 0.3, y, y + facadeHeight, fz0, zFront, facadeWall);
    fb.block(doorX - dw / 2, doorX + dw / 2, y + 2.35, y + facadeHeight, fz0, zFront, facadeWall);
    doorPanel(fb, doorX, y, zFront + 0.02, { color: doorColor, w: 1.1, h: 2.25 });
    for (const wx of windowsAt) windowUnit(fb, wx, y + 1.7, zFront + 0.03, 1.1, 1.0, { lit: true, litColor: '#c9b27f' });
  }
  facadeExtra?.(fb, group);
  fb.finalize();
  // clone materials so this facade can fade on its own
  group.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.transparent = true;
    }
  });
  b.root.add(group);
  return world.addFacade({ id, group, x0: x0 - 0.3, x1: x1 + 0.3, y, h: facadeHeight, z: zFront - 0.4 });
}

/* ------------------------------------------------------------ street */

export function streetLamp(world, b, x, y, z, { broken = false, color = '#ffc57a', h = 5, flicker = false, arm = 1 } = {}) {
  b.cyl(x, y + h / 2, z, 0.08, 0.11, h, metal(), { seg: 6 });
  b.box(x, y + h, z + 0.45 * arm, 0.1, 0.1, 0.9, metal(), { shadow: false });
  b.box(x, y + h - 0.08, z + 0.95 * arm, 0.42, 0.14, 0.32, mat('metal', '#55595e'), { shadow: false });
  if (!broken) {
    b.box(x, y + h - 0.18, z + 0.95 * arm, 0.3, 0.07, 0.24, glow(color, 1.4), { shadow: false });
    b.lamp(x, y + h - 0.5, z + 1.1 * arm, color, 18, 12, { flicker });
    const cone = new THREE.CylinderGeometry(0.2, 1.9, h - 0.2, 10, 1, true);
    b.add(cone, additive(color, 0.035), x, y + (h - 0.2) / 2, z + 0.95 * arm, { shadow: false, receive: false });
  } else {
    b.box(x + 0.15, y + h - 0.5, z + 0.95 * arm, 0.02, 0.7, 0.02, dark(), { shadow: false, rz: 0.4 });
  }
}

export function utilityPole(b, x, y, z, h = 8) {
  b.cyl(x, y + h / 2, z, 0.11, 0.15, h, mat('concrete', '#77746c'), { seg: 6 });
  for (const off of [0.2, 0.7]) b.box(x, y + h - off, z, 1.4, 0.08, 0.08, woodDark(), { shadow: false });
  b.box(x + 0.2, y + h - 1.6, z + 0.15, 0.4, 0.55, 0.3, mat('metal', '#6a6f73'), { shadow: false });
}

/** Sagging bundle of wires between two points - the classic "spaghetti wires". */
export function wires(b, x0, x1, y, z, count = 4, seed = 3) {
  const rnd = seeded(seed + Math.round(x0 * 3));
  const m = mat('grain', '#111214');
  for (let i = 0; i < count; i++) {
    const y0 = y - rnd() * 0.9;
    const y1 = y - rnd() * 0.9;
    const sag = 0.25 + rnd() * 0.7;
    const zz = z + (rnd() - 0.5) * 0.8;
    const segs = 8;
    let px = x0;
    let py = y0;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const nx = x0 + (x1 - x0) * t;
      const ny = y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * sag;
      b.line(px, py, zz, nx, ny, zz, 0.025, m);
      px = nx;
      py = ny;
    }
  }
}

export function sampayan(b, x0, x1, y, z, seed = 5) {
  const rnd = seeded(seed + Math.round(x0));
  b.line(x0, y, z, x1, y, z, 0.02, mat('grain', '#2c2c2c'));
  const colors = ['#c7c2b4', '#7a8a9a', '#9a5d52', '#d9d4c7', '#5f7a63', '#b59a5e', '#e4e0d5'];
  for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.55 + rnd() * 0.3) {
    const h = 0.45 + rnd() * 0.45;
    const w = 0.3 + rnd() * 0.25;
    const m = mat('grain', colors[Math.floor(rnd() * colors.length)]);
    b.box(x, y - h / 2 - 0.02, z, w, h, 0.03, m, { rz: (rnd() - 0.5) * 0.08 });
    if (rnd() < 0.4) b.box(x, y - 0.12, z, w + 0.3, 0.2, 0.03, m);
    b.box(x, y, z, 0.05, 0.09, 0.05, wood(), { shadow: false });
  }
}

/** Fiesta banderitas: strings of little triangles - an echo of the structure itself. */
export function banderitas(b, x0, x1, y, z, colors = ['#c94f4f', '#e0b23c', '#4f8fc9', '#5aa469', '#d06ca6']) {
  const segs = Math.round((x1 - x0) / 0.45);
  let px = x0;
  let py = y;
  const sag = Math.min(1.2, (x1 - x0) * 0.05);
  for (let s = 1; s <= segs; s++) {
    const t = s / segs;
    const nx = x0 + (x1 - x0) * t;
    const ny = y - Math.sin(Math.PI * t) * sag;
    b.line(px, py, z, nx, ny, z, 0.015, mat('grain', '#2a2a2a'));
    const tri = new THREE.ConeGeometry(0.14, 0.32, 3, 1);
    b.add(tri, mat('grain', colors[s % colors.length]), (px + nx) / 2, (py + ny) / 2 - 0.19, z, { rx: Math.PI, scale: [1, 1, 0.12], shadow: false });
    px = nx;
    py = ny;
  }
}

export function puddle(b, x, y, z, rx, rz, color = '#5c7480') {
  const g = new THREE.CircleGeometry(1, 14);
  b.add(g, gloss('water', color, 120, { transparent: true, opacity: 0.82 }), x, y + 0.012, z, { rx: -Math.PI / 2, scale: [rx, rz, 1], shadow: false, receive: true });
}

export function crate(b, x, y, z, s = 0.6, ry = 0) {
  b.box(x, y + s / 2, z, s, s, s, wood(), { ry });
  b.box(x, y + s / 2, z + s / 2 + 0.005, s * 0.92, 0.07, 0.01, woodDark(), { ry, shadow: false });
}

export function drum(b, x, y, z, color = '#3a6ea5') {
  b.cyl(x, y + 0.55, z, 0.36, 0.36, 1.1, mat('painted_clean', color), { seg: 10 });
  for (const h of [0.25, 0.85]) b.cyl(x, y + h, z, 0.38, 0.38, 0.06, mat('painted_clean', color), { seg: 10 });
  b.cyl(x, y + 1.11, z, 0.33, 0.33, 0.02, mat('water', '#8fb6c2'), { seg: 10 });
}

export function timba(b, x, y, z, color = '#b84c3e') {
  b.cyl(x, y + 0.18, z, 0.18, 0.14, 0.36, mat('painted_clean', color), { seg: 9 });
  b.box(x, y + 0.4, z, 0.34, 0.02, 0.02, metal(), { shadow: false });
  // tabo (the water dipper)
  b.cyl(x + 0.24, y + 0.08, z + 0.12, 0.09, 0.08, 0.1, mat('painted_clean', '#4c86b5'), { seg: 8 });
  b.box(x + 0.36, y + 0.12, z + 0.12, 0.16, 0.02, 0.03, mat('painted_clean', '#4c86b5'), { shadow: false });
}

export function paintCanPlant(b, x, y, z, seed = 2) {
  const rnd = seeded(seed + Math.round(x * 5));
  b.cyl(x, y + 0.16, z, 0.16, 0.15, 0.32, mat('rust', '#c9c2b0'), { seg: 8 });
  for (let i = 0; i < 6; i++)
    b.box(x + (rnd() - 0.5) * 0.3, y + 0.38 + rnd() * 0.3, z + (rnd() - 0.5) * 0.3, 0.16, 0.06, 0.1, mat('leaves', '#c9d9c0'), { ry: rnd() * 3, rz: rnd() - 0.5 });
}

export function trashPile(b, x, y, z, seed = 9) {
  const rnd = seeded(seed + Math.round(x * 7));
  const cols = ['#2b2b2e', '#3d3b36', '#4d5a4a', '#59483a', '#d6d2c4'];
  for (let i = 0; i < 7; i++) {
    const r = 0.18 + rnd() * 0.2;
    b.sphere(x + (rnd() - 0.5) * 1.1, y + r * 0.7, z + (rnd() - 0.5) * 0.6, r, mat('grain', cols[Math.floor(rnd() * cols.length)]), { seg: 7 });
  }
}

export function rubble(b, x, y, z, w = 3, seed = 11) {
  const rnd = seeded(seed + Math.round(x * 3));
  for (let i = 0; i < 16; i++) {
    const s = 0.15 + rnd() * 0.45;
    b.box(x + (rnd() - 0.5) * w, y + s * 0.3, z + (rnd() - 0.5) * 1.4, s * 1.3, s * 0.7, s, mat(rnd() < 0.5 ? 'concrete_dirty' : 'chb', '#b0aba0'), {
      ry: rnd() * 3, rz: (rnd() - 0.5) * 0.7, rx: (rnd() - 0.5) * 0.5,
    });
    if (rnd() < 0.2) b.box(x + (rnd() - 0.5) * w, y + 0.6, z + (rnd() - 0.5), 0.05, 1.2 * rnd() + 0.3, 0.05, rust(), { rz: rnd() - 0.5 });
  }
}

export function bench(b, x, y, z, w = 1.8, color = '#8a6a52') {
  b.box(x, y + 0.45, z, w, 0.09, 0.42, mat('wood', color));
  for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) b.box(x + dx, y + 0.22, z, 0.1, 0.45, 0.36, mat('wood', color));
}

export function table(b, x, y, z, w = 1.3, d = 0.8, color = '#a7784d', h = 0.78) {
  b.box(x, y + h, z, w, 0.08, d, mat('wood', color));
  for (const dx of [-w / 2 + 0.08, w / 2 - 0.08])
    for (const dz of [-d / 2 + 0.08, d / 2 - 0.08]) b.box(x + dx, y + h / 2, z + dz, 0.07, h, 0.07, mat('wood', color));
}

export function chair(b, x, y, z, color = '#8a6a52', ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  b.box(x, y + 0.45, z, 0.48, 0.07, 0.46, mat('wood', color), { ry });
  b.box(x - s * 0.21, y + 0.78, z - c * 0.21, 0.48, 0.6, 0.06, mat('wood', color), { ry });
  for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]])
    b.box(x + dx * c + dz * s, y + 0.22, z - dx * s + dz * c, 0.05, 0.45, 0.05, mat('wood', color), { shadow: false });
}

/** Monobloc plastic chair - found in every barangay. */
export function monobloc(b, x, y, z, color = '#e9e6dc') {
  const m = mat('painted_clean', color);
  b.box(x, y + 0.45, z, 0.5, 0.06, 0.46, m);
  b.box(x, y + 0.8, z - 0.22, 0.46, 0.55, 0.04, m, { rx: -0.1 });
  for (const [dx, dz] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) b.box(x + dx, y + 0.22, z + dz, 0.05, 0.46, 0.05, m, { rz: dx * 0.25 });
}

/* ------------------------------------------------------------ home */

export function bed(b, x, y, z, { w = 2.1, blanket = '#6b7b8a', banig = true } = {}) {
  b.box(x, y + 0.25, z, w, 0.14, 1.1, mat('wood', '#7a5a44'));
  for (const dx of [-w / 2 + 0.08, w / 2 - 0.08]) b.box(x + dx, y + 0.12, z, 0.12, 0.25, 1.1, mat('wood', '#7a5a44'));
  b.box(x, y + 0.34, z, w - 0.06, 0.04, 1.04, banig ? mat('banig') : mat('grain', '#d8d2c2'));
  b.box(x + w * 0.18, y + 0.39, z + 0.02, w * 0.55, 0.07, 1.06, mat('grain', blanket));
  b.box(x - w / 2 + 0.3, y + 0.44, z, 0.42, 0.14, 0.7, mat('grain', '#dcd7c8'));
}

export function cabinet(b, x, y, z, color = '#7b5a43') {
  b.box(x, y + 1.0, z, 1.2, 2.0, 0.6, mat('wood', color));
  b.box(x - 0.3, y + 1.0, z + 0.31, 0.55, 1.85, 0.02, mat('wood', '#966f54'), { shadow: false });
  b.box(x + 0.3, y + 1.0, z + 0.31, 0.55, 1.85, 0.02, mat('wood', '#966f54'), { shadow: false });
  for (const dx of [-0.06, 0.06]) b.box(x + dx, y + 1.05, z + 0.35, 0.04, 0.14, 0.04, mat('metal', '#d0b97a'), { shadow: false });
}

export function electricFan(b, x, y, z) {
  b.cyl(x, y + 0.05, z, 0.22, 0.25, 0.1, mat('painted_clean', '#d8d6cc'));
  b.cyl(x, y + 0.55, z, 0.03, 0.03, 0.9, metal(), { seg: 6 });
  b.cyl(x, y + 1.05, z + 0.02, 0.28, 0.28, 0.08, mat('metal', '#9aa3a8'), { rx: Math.PI / 2, seg: 12 });
  b.cyl(x, y + 1.05, z + 0.08, 0.07, 0.07, 0.08, mat('painted_clean', '#4c86b5'), { rx: Math.PI / 2 });
}

export function radio(b, x, y, z, color = '#8a4b38') {
  b.box(x, y + 0.14, z, 0.5, 0.28, 0.18, mat('wood', color));
  b.cyl(x - 0.12, y + 0.13, z + 0.1, 0.09, 0.09, 0.02, dark(), { rx: Math.PI / 2 });
  b.box(x + 0.1, y + 0.18, z + 0.1, 0.18, 0.08, 0.02, glow('#e7b45a', 0.8), { shadow: false });
  b.box(x + 0.16, y + 0.45, z, 0.015, 0.4, 0.015, metal(), { rz: -0.35, shadow: false });
}

export function calendar(b, x, y, z) {
  b.box(x, y, z, 0.55, 0.7, 0.03, mat('painted_clean', '#efe9da'), { shadow: false });
  b.box(x, y + 0.22, z + 0.02, 0.5, 0.2, 0.01, mat('painted_clean', '#c9503f'), { shadow: false });
  for (let i = 0; i < 4; i++) b.box(x, y - 0.02 - i * 0.09, z + 0.02, 0.44, 0.02, 0.01, dark(), { shadow: false });
}

export function photoFrame(b, x, y, z, tint = '#6e5a45') {
  b.box(x, y, z, 0.36, 0.44, 0.04, mat('wood', '#4a3426'), { shadow: false });
  b.box(x, y, z + 0.025, 0.28, 0.36, 0.01, mat('grain', '#c8bca2'), { shadow: false });
  b.sphere(x, y + 0.05, z + 0.03, 0.07, mat('grain', tint), { shadow: false });
  b.box(x, y - 0.1, z + 0.03, 0.18, 0.12, 0.01, mat('grain', tint), { shadow: false });
}

export function altar(b, x, y, z) {
  b.box(x, y, z + 0.12, 0.8, 0.06, 0.28, mat('wood', '#8a6a52'));
  b.cyl(x, y + 0.2, z + 0.14, 0.06, 0.11, 0.32, mat('painted_clean', '#a83f3a'), { seg: 8 });
  b.sphere(x, y + 0.42, z + 0.14, 0.075, mat('grain', '#d7a27b'));
  b.cyl(x, y + 0.5, z + 0.14, 0.06, 0.06, 0.04, mat('metal', '#e6c155'), { seg: 6 });
  for (const dx of [-0.26, 0.26]) {
    b.cyl(x + dx, y + 0.11, z + 0.14, 0.05, 0.05, 0.14, glow('#ffb35a', 0.7), { seg: 6 });
    b.sphere(x + dx, y + 0.22, z + 0.14, 0.025, glow('#ffd28a', 1.6), { seg: 6 });
  }
}

export function kitchen(b, x, y, z) {
  b.box(x, y + 0.45, z, 1.9, 0.9, 0.6, mat('tile', '#c8c2b0'));
  b.box(x - 0.45, y + 0.93, z, 0.55, 0.06, 0.45, dark());
  b.cyl(x - 0.45, y + 1.11, z, 0.24, 0.22, 0.3, mat('metal', '#a7adb2'), { seg: 10 });
  b.cyl(x - 0.45, y + 1.29, z, 0.25, 0.25, 0.05, mat('metal', '#8d9398'), { seg: 10 });
  b.cyl(x + 0.45, y + 0.99, z, 0.22, 0.18, 0.12, mat('metal', '#b9bec2'), { seg: 10 });
  for (let i = 0; i < 4; i++) b.cyl(x - 0.7 + i * 0.3, y + 1.7, z - 0.25, 0.09, 0.09, 0.2, mat('painted_clean', ['#c94f4f', '#e0b23c', '#4f8fc9', '#5aa469'][i]), { seg: 8 });
  b.box(x, y + 1.55, z - 0.22, 1.6, 0.05, 0.2, wood());
}

/* ------------------------------------------------------------ vehicles & vendors */

function wheel(b, x, y, z, r = 0.38) {
  b.cyl(x, y + r, z, r, r, 0.22, mat('grain', '#17181a'), { rx: Math.PI / 2, seg: 14 });
  b.cyl(x, y + r, z + 0.12, r * 0.45, r * 0.45, 0.04, mat('metal', '#c9ced2'), { rx: Math.PI / 2, seg: 10 });
}

export function jeepney(b, x, y, z, { body = '#c7ccd1', stripe = '#c0392b', accent = '#2e6db4', sign = 'GITNA - TERMINAL', facing = 1 } = {}) {
  const f = facing;
  const bodyMat = mat('metal', body);
  b.box(x - 0.45 * f, y + 1.15, z, 3.3, 0.75, 1.45, bodyMat);
  b.box(x - 0.45 * f, y + 2.0, z - 0.02, 3.3, 0.1, 1.55, mat('metal', body));
  for (let i = 0; i < 6; i++) b.box(x - (1.9 - i * 0.56) * f, y + 1.72, z + 0.72, 0.06, 0.5, 0.04, mat('metal', '#e8eaec'), { shadow: false });
  b.box(x - 0.45 * f, y + 1.7, z - 0.72, 3.2, 0.5, 0.04, dark(), { shadow: false });
  // hood and grille
  b.box(x + 1.65 * f, y + 1.05, z, 1.0, 0.6, 1.2, bodyMat);
  b.box(x + 2.18 * f, y + 0.98, z, 0.08, 0.55, 1.05, mat('metal', '#e8eaec'));
  for (let i = -0.35; i <= 0.36; i += 0.175) b.box(x + 2.23 * f, y + 0.98, z + i, 0.02, 0.48, 0.05, dark(), { shadow: false });
  b.box(x + 2.15 * f, y + 0.55, z, 0.2, 0.18, 1.55, mat('metal', '#e8eaec'));
  b.box(x + 1.25 * f, y + 1.7, z, 0.12, 0.6, 1.4, dark());
  // the iconic horse hood ornaments
  for (const dz of [-0.2, 0.2]) {
    b.box(x + 1.95 * f, y + 1.45, z + dz, 0.22, 0.1, 0.05, mat('metal', '#f2f2f2'), { shadow: false });
    b.box(x + 2.05 * f, y + 1.55, z + dz, 0.06, 0.18, 0.05, mat('metal', '#f2f2f2'), { shadow: false, rz: -0.4 * f });
  }
  // painted stripes and panels
  b.box(x - 0.45 * f, y + 1.0, z + 0.735, 3.3, 0.14, 0.02, mat('painted_clean', stripe), { shadow: false });
  b.box(x - 0.45 * f, y + 1.3, z + 0.735, 3.3, 0.08, 0.02, mat('painted_clean', accent), { shadow: false });
  b.box(x + 1.65 * f, y + 1.1, z + 0.61, 0.95, 0.12, 0.02, mat('painted_clean', stripe), { shadow: false });
  b.sign(x - 0.45 * f, y + 2.2, z + 0.66, sign, { h: 0.34, bg: '#f5d547', fg: '#1d1d1d', size: 20 });
  b.sphere(x + 2.22 * f, y + 1.2, z + 0.42, 0.09, glow('#fff1c4', 0.9));
  wheel(b, x + 1.6 * f, y, z + 0.7);
  wheel(b, x - 1.45 * f, y, z + 0.7);
  wheel(b, x + 1.6 * f, y, z - 0.7);
  wheel(b, x - 1.45 * f, y, z - 0.7);
}

export function tricycle(b, x, y, z, { color = '#3d7a68', facing = 1 } = {}) {
  const f = facing;
  b.box(x - 0.35 * f, y + 0.85, z + 0.45, 1.2, 0.95, 0.75, mat('metal', color));
  b.box(x - 0.35 * f, y + 1.48, z + 0.45, 1.3, 0.1, 0.9, mat('metal', color));
  b.box(x - 0.1 * f, y + 1.08, z + 0.835, 0.55, 0.45, 0.02, dark(), { shadow: false });
  b.box(x + 0.6 * f, y + 0.75, z - 0.2, 0.7, 0.25, 0.25, mat('metal', '#3b3f44'));
  b.box(x + 0.45 * f, y + 0.98, z - 0.2, 0.55, 0.12, 0.3, dark());
  b.box(x + 1.0 * f, y + 0.95, z - 0.2, 0.08, 0.6, 0.08, metal(), { rz: 0.35 * f });
  b.box(x + 0.9 * f, y + 1.28, z - 0.2, 0.08, 0.06, 0.55, metal(), { shadow: false });
  wheel(b, x + 1.15 * f, y, z - 0.2, 0.3);
  wheel(b, x - 0.05 * f, y, z - 0.25, 0.3);
  wheel(b, x - 0.45 * f, y, z + 0.85, 0.3);
}

export function fishballCart(b, x, y, z) {
  b.box(x, y + 0.85, z, 1.2, 0.3, 0.7, mat('painted_clean', '#c7493a'));
  b.box(x, y + 1.02, z, 1.05, 0.05, 0.55, mat('metal', '#6a6e72'));
  b.cyl(x - 0.25, y + 1.08, z, 0.28, 0.22, 0.1, dark(), { seg: 10 });
  for (let i = 0; i < 7; i++) b.sphere(x - 0.4 + (i % 4) * 0.1, y + 1.14, z - 0.1 + Math.floor(i / 4) * 0.15, 0.05, mat('grain', '#e9b867'), { seg: 6 });
  for (let i = 0; i < 3; i++) b.cyl(x + 0.18 + i * 0.16, y + 1.14, z + 0.14, 0.06, 0.06, 0.18, mat('painted_clean', ['#8a4a23', '#c96f2a', '#7a2a2a'][i]), { seg: 8 });
  for (const dx of [-0.55, 0.55]) b.box(x + dx, y + 1.65, z - 0.28, 0.06, 1.5, 0.06, metal());
  b.box(x, y + 2.42, z, 1.45, 0.07, 0.95, mat('yero', '#d8b55a'), { rx: 0.1 });
  b.sign(x, y + 2.18, z + 0.44, 'FISHBALL ₱1', { h: 0.26, bg: '#f3efe2', size: 18 });
  wheel(b, x - 0.38, y, z + 0.34, 0.33);
  wheel(b, x + 0.38, y, z + 0.34, 0.33);
  b.box(x + 0.85, y + 0.9, z, 0.5, 0.05, 0.05, metal(), { rz: 0.3 });
}

export function marketStall(b, x, y, z, { tarp = '#b84c3e', goods = 'veg', w = 2.2 } = {}) {
  b.box(x, y + 0.75, z, w, 0.1, 0.8, wood());
  b.box(x, y + 0.38, z - 0.05, w - 0.2, 0.7, 0.55, woodDark());
  for (const dx of [-w / 2 + 0.06, w / 2 - 0.06]) b.box(x + dx, y + 1.35, z - 0.35, 0.07, 1.9, 0.07, metal(), { shadow: false });
  b.box(x, y + 2.35, z + 0.05, w + 0.3, 0.06, 1.2, mat('grain', tarp), { rx: 0.18 });
  for (let i = 0; i < 6; i++) b.box(x - w / 2 + (i + 0.5) * (w / 6), y + 2.18, z + 0.66, w / 6 - 0.04, 0.18, 0.03, mat('grain', i % 2 ? tarp : '#e8e3d6'), { shadow: false });
  const rnd = seeded(Math.round(x * 11));
  const palette = {
    veg: ['#5f9a48', '#8fbf4f', '#c94f3a', '#d9a441', '#6b4c8a'],
    fish: ['#a9b7c0', '#8fa1ac', '#c9d4da', '#7b8c96'],
    cans: ['#c0392b', '#d35400', '#2980b9', '#27ae60'],
    parts: ['#6a6e72', '#2b2b2b', '#c9a227', '#8a8f94'],
    fruit: ['#e3b23c', '#e67e22', '#5aa469', '#c0392b'],
  }[goods] || ['#aaa'];
  for (let i = 0; i < 26; i++) {
    const c = palette[Math.floor(rnd() * palette.length)];
    const gx = x - w / 2 + 0.18 + rnd() * (w - 0.36);
    const gz = z - 0.25 + rnd() * 0.5;
    if (goods === 'cans' || goods === 'parts') b.cyl(gx, y + 0.88, gz, 0.07, 0.07, 0.14, mat('painted_clean', c), { seg: 7 });
    else if (goods === 'fish') b.sphere(gx, y + 0.85, gz, 0.07, mat('metal', c), { scale: [1.8, 0.6, 0.8], seg: 6 });
    else b.sphere(gx, y + 0.87, gz, 0.085, mat('grain', c), { seg: 6 });
  }
}

/* ------------------------------------------------------------ estate (Tuktok) */

export function column(b, x, y, z, h = 6, color = '#f4efe2') {
  const m = gloss('marble', color, 80);
  b.box(x, y + 0.15, z, 0.9, 0.3, 0.9, m);
  b.cyl(x, y + h / 2, z, 0.3, 0.34, h - 0.5, m, { seg: 14 });
  b.box(x, y + h - 0.12, z, 0.95, 0.24, 0.95, m);
  b.box(x, y + h + 0.05, z, 1.1, 0.12, 1.1, mat('metal', '#e8c35c'));
}

export function tree(b, x, y, z, { r = 1.1, h = 2.2, shape = 'round', seed = 4 } = {}) {
  b.cyl(x, y + h / 2, z, 0.14, 0.2, h, mat('bark'), { seg: 7 });
  const leaf = mat('leaves', '#ffffff');
  const rnd = seeded(seed + Math.round(x * 3));
  if (shape === 'cone') {
    for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(r * (1 - i * 0.22), r * 1.3, 9), leaf, x, y + h + i * r * 0.62, z);
  } else {
    b.sphere(x, y + h + r * 0.6, z, r, leaf, { seg: 10 });
    for (let i = 0; i < 4; i++) b.sphere(x + (rnd() - 0.5) * r * 1.6, y + h + r * 0.5 + (rnd() - 0.4) * r, z + (rnd() - 0.5) * r, r * 0.55, leaf, { seg: 8 });
  }
}

export function hedge(b, x0, x1, y, z, h = 0.8) {
  b.block(x0, x1, y, y + h, z - 0.35, z + 0.35, mat('leaves', '#d8ead0'));
}

/** Perfectly identical flowers - because here, even nature is manufactured. */
export function flowerBed(b, x0, x1, y, z, color = '#ff4f6d') {
  b.block(x0, x1, y, y + 0.22, z - 0.4, z + 0.4, mat('painted_clean', '#f1ece0'));
  b.block(x0 + 0.08, x1 - 0.08, y + 0.2, y + 0.24, z - 0.32, z + 0.32, mat('soil'), { shadow: false });
  for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.3)
    for (const dz of [-0.16, 0.16]) {
      b.box(x, y + 0.34, z + dz, 0.03, 0.22, 0.03, mat('grain', '#3f8f3a'), { shadow: false });
      b.sphere(x, y + 0.48, z + dz, 0.08, mat('painted_clean', color), { seg: 6, shadow: false });
      b.sphere(x, y + 0.5, z + dz + 0.05, 0.035, glow('#ffd84a', 0.9), { seg: 5, shadow: false });
    }
}

export function fountain(world, b, x, y, z) {
  const m = gloss('marble', '#f5f1e6', 90);
  b.cyl(x, y + 0.3, z, 1.8, 1.9, 0.6, m, { seg: 20 });
  b.cyl(x, y + 0.62, z, 1.62, 1.62, 0.04, gloss('water', '#63c4e8', 150), { seg: 20, shadow: false });
  b.cyl(x, y + 1.1, z, 0.16, 0.24, 1.1, m, { seg: 10 });
  b.cyl(x, y + 1.7, z, 0.75, 0.35, 0.18, m, { seg: 16 });
  b.cyl(x, y + 1.82, z, 0.66, 0.66, 0.04, gloss('water', '#8ad8f5', 150), { seg: 16, shadow: false });
  b.sphere(x, y + 2.15, z, 0.16, mat('metal', '#f0ca5e'));
  world.addWaterJet(b.root, x, y + 2.1, z);
}

export function chandelier(b, x, y, z, r = 0.9) {
  b.box(x, y + 0.6, z, 0.04, 1.2, 0.04, mat('metal', '#e8c35c'), { shadow: false });
  b.add(new THREE.TorusGeometry(r, 0.05, 6, 24), mat('metal', '#e8c35c'), x, y, z, { rx: Math.PI / 2 });
  b.add(new THREE.TorusGeometry(r * 0.55, 0.04, 6, 18), mat('metal', '#e8c35c'), x, y + 0.3, z, { rx: Math.PI / 2 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.sphere(x + Math.cos(a) * r, y + 0.12, z + Math.sin(a) * r, 0.07, glow('#fff3c8', 1.6), { seg: 6, shadow: false });
    b.box(x + Math.cos(a) * r, y - 0.2, z + Math.sin(a) * r, 0.04, 0.2, 0.04, gloss('marble', '#cfe8ff', 200), { shadow: false });
  }
}

export function statueClimber(b, x, y, z) {
  const m = gloss('marble', '#efe7d4', 90);
  const gold = mat('metal', '#f0ca5e');
  b.box(x, y + 0.35, z, 2.4, 0.7, 1.2, m);
  // figures on all fours forming steps...
  for (const [dx, dy] of [[-0.75, 0.7], [-0.05, 1.05], [0.6, 1.4]]) {
    b.box(x + dx, y + dy + 0.28, z, 0.62, 0.24, 0.34, m);
    b.sphere(x + dx - 0.36, y + dy + 0.3, z, 0.13, m);
    b.box(x + dx - 0.2, y + dy + 0.08, z, 0.1, 0.3, 0.26, m);
    b.box(x + dx + 0.2, y + dy + 0.08, z, 0.1, 0.3, 0.26, m);
  }
  // ...with one golden man striding on their backs
  b.box(x + 0.6, y + 2.15, z, 0.3, 0.55, 0.24, gold);
  b.sphere(x + 0.6, y + 2.6, z, 0.16, gold);
  b.box(x + 0.5, y + 1.8, z, 0.11, 0.4, 0.14, gold, { rz: -0.4 });
  b.box(x + 0.75, y + 1.85, z, 0.11, 0.35, 0.14, gold, { rz: 0.5 });
  b.box(x + 0.82, y + 2.42, z, 0.5, 0.09, 0.09, gold, { rz: 0.6 });
}

/* ------------------------------------------------------------ work (Gitna) */

export function officeDesk(b, x, y, z, { monitor = true, papers = true, screen = '#9fd8ff' } = {}) {
  table(b, x, y, z, 1.5, 0.75, '#b59270', 0.76);
  if (monitor) {
    b.box(x - 0.25, y + 1.05, z - 0.15, 0.55, 0.42, 0.4, mat('painted_clean', '#c9c5b7'));
    b.box(x - 0.25, y + 1.07, z + 0.06, 0.44, 0.3, 0.02, glow(screen, 0.75), { shadow: false });
    b.box(x - 0.25, y + 0.82, z + 0.18, 0.5, 0.04, 0.18, mat('painted_clean', '#bfbaad'));
  }
  if (papers) for (let i = 0; i < 3; i++) b.box(x + 0.4, y + 0.82 + i * 0.03, z + 0.05, 0.3, 0.025, 0.36, mat('painted_clean', '#f0ecdf'), { ry: i * 0.15, shadow: false });
}

export function partition(b, x, y, z, w = 0.1, h = 1.35, d = 1.6) {
  b.box(x, y + h / 2, z, w, h, d, mat('carpet', '#a8adb8'));
  b.box(x, y + h + 0.03, z, w + 0.06, 0.06, d + 0.04, mat('metal', '#aab0b6'), { shadow: false });
}

export function fluorescent(world, b, x, y, z, { flicker = false, intensity = 8, range = 8 } = {}) {
  b.box(x, y, z, 1.5, 0.08, 0.2, mat('painted_clean', '#d8dcd8'), { shadow: false });
  b.box(x, y - 0.06, z, 1.35, 0.05, 0.08, glow('#e8fff4', 1.25), { shadow: false });
  b.lamp(x, y - 0.3, z + 0.3, '#dff7ee', intensity, range, { flicker });
}

export function filingCabinet(b, x, y, z, color = '#7d8a80') {
  b.box(x, y + 0.75, z, 0.7, 1.5, 0.6, mat('metal', color));
  for (let i = 0; i < 4; i++) {
    b.box(x, y + 0.22 + i * 0.36, z + 0.31, 0.62, 0.32, 0.02, mat('metal', '#93a096'), { shadow: false });
    b.box(x, y + 0.27 + i * 0.36, z + 0.34, 0.16, 0.04, 0.02, mat('metal', '#dfe3e6'), { shadow: false });
  }
}

export function counterWindow(b, x, y, z, w = 4) {
  b.box(x, y + 0.55, z, w, 1.1, 0.5, mat('wood', '#7c5a42'));
  b.box(x, y + 1.13, z, w + 0.1, 0.07, 0.65, mat('marble', '#d8d2c2'));
  for (let i = -w / 2; i <= w / 2 + 0.01; i += w / 3) b.box(x + i, y + 1.9, z, 0.08, 1.5, 0.08, mat('metal', '#8d9398'));
  b.box(x, y + 2.68, z, w + 0.1, 0.1, 0.12, mat('metal', '#8d9398'));
  b.box(x, y + 1.9, z, w, 1.45, 0.02, gloss('grain', '#9fc4d0', 120, { transparent: true, opacity: 0.18 }), { shadow: false });
}

export function queueRope(b, x0, x1, y, z) {
  for (let x = x0; x <= x1 + 0.01; x += 1.4) {
    b.cyl(x, y + 0.45, z, 0.05, 0.07, 0.9, mat('metal', '#d0b97a'), { seg: 8 });
    if (x + 1.4 <= x1 + 0.01) b.line(x, y + 0.85, z, x + 1.4, y + 0.85, z, 0.05, mat('grain', '#8a2f2f'));
  }
}

export function loudspeaker(b, x, y, z, facing = 1) {
  b.cyl(x, y, z, 0.32, 0.12, 0.5, mat('metal', '#c9ccce'), { seg: 10, rz: (-Math.PI / 2) * facing });
  b.cyl(x - 0.3 * facing, y, z, 0.12, 0.12, 0.18, mat('metal', '#5a5e62'), { seg: 8, rz: Math.PI / 2 });
}

export function poster(b, x, y, z, lines, { h = 1.1, bg = '#e9dcae', fg = '#7a1f1f', stripe = '#1f4e8a', ry = 0 } = {}) {
  return b.sign(x, y, z, lines, { h, bg, fg, stripe, border: '#3a3a3a', size: 18, pad: 10, ry });
}

export function graffiti(b, x, y, z, text, { h = 0.5, color = '#d9d2c3' } = {}) {
  return b.sign(x, y, z, text, { h, bg: null, border: null, fg: color, size: 20, font: 'Pixelify Sans' });
}

export function pipeRun(b, x0, x1, y, z, r = 0.15, color = '#6d7378') {
  b.cyl((x0 + x1) / 2, y, z, r, r, x1 - x0, mat('metal', color), { rz: Math.PI / 2, seg: 8 });
  for (let x = x0 + 1.5; x < x1; x += 4) b.cyl(x, y, z, r * 1.35, r * 1.35, 0.14, mat('rust'), { rz: Math.PI / 2, seg: 8 });
}
