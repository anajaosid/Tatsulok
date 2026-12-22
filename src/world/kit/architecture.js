// Stairs, ladders, catwalks and doors shared by all districts.

import * as THREE from 'three';
import { mat, glow } from './materials.js';

/** Visible staircase between two points (rail geometry is registered separately). */
export function stairFlight(b, from, to, { width = 1.7, step = mat('concrete', '#8f8b83'), rail = mat('rust', '#a0765c'), stringer = mat('concrete_dirty', '#7d796f'), posts = true } = {}) {
  const [x0, y0, z] = from;
  const [x1, y1] = to;
  const rise = y1 - y0;
  const run = x1 - x0;
  const n = Math.max(2, Math.round(Math.abs(rise) / 0.32));
  const sx = run / n;
  const sy = rise / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + sx * (i + 0.5);
    const top = y0 + sy * (i + 1);
    b.box(cx, top - 0.14, z, Math.abs(sx) + 0.04, 0.28, width, step);
  }
  const len = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run);
  b.box((x0 + x1) / 2, (y0 + y1) / 2 - 0.45, z + width / 2 - 0.05, len, 0.42, 0.14, stringer, { rz: angle });
  b.box((x0 + x1) / 2, (y0 + y1) / 2 - 0.45, z - width / 2 + 0.05, len, 0.42, 0.14, stringer, { rz: angle });
  if (posts) {
    const k = Math.floor(len / 2);
    for (let i = 0; i <= k; i++) {
      const t = i / k;
      b.box(x0 + run * t, y0 + rise * t + 0.55, z - width / 2 + 0.06, 0.08, 1.1, 0.08, rail, { shadow: false });
    }
    b.box((x0 + x1) / 2, (y0 + y1) / 2 + 1.1, z - width / 2 + 0.06, len, 0.08, 0.1, rail, { rz: angle, shadow: false });
  }
}

export function ladder(b, x, y0, y1, z, color = '#9b6a4a') {
  const m = mat('rust', color);
  for (const dx of [-0.32, 0.32]) b.box(x + dx, (y0 + y1) / 2 + 0.3, z, 0.08, y1 - y0 + 0.6, 0.08, m);
  for (let y = y0 + 0.3; y < y1 + 0.4; y += 0.34) b.box(x, y, z, 0.66, 0.05, 0.05, m, { shadow: false });
}

/** Grated catwalk / landing with its collider. */
export function catwalk(b, x0, x1, y, z = -2.6, { width = 1.8, rails = true, collide = true, color = '#7a7f84', support = true } = {}) {
  b.block(x0, x1, y - 0.22, y - 0.02, z - width / 2, z + width / 2, mat('metal', color));
  for (let x = x0 + 0.15; x < x1; x += 0.3) b.box(x, y, z, 0.08, 0.02, width - 0.1, mat('metal', '#5d6266'), { shadow: false });
  if (rails) {
    for (let x = x0; x <= x1 + 0.001; x += Math.max(0.9, (x1 - x0) / Math.ceil((x1 - x0) / 1.6)))
      b.box(x, y + 0.5, z - width / 2 + 0.05, 0.07, 1.0, 0.07, mat('rust', '#9b7660'), { shadow: false });
    b.box((x0 + x1) / 2, y + 1.0, z - width / 2 + 0.05, x1 - x0, 0.07, 0.09, mat('rust', '#9b7660'), { shadow: false });
  }
  if (support) {
    b.box((x0 + x1) / 2, y - 0.4, z - 0.4, x1 - x0, 0.16, 0.16, mat('rust', '#70503e'));
  }
  if (collide) b.solid(x0, x1, y - 0.3, y, z - width / 2, z + width / 2);
}

/**
 * Door between the street lane (z=0) and an interior lane. The player uses
 * it with E, or W to enter / S to leave.
 */
export function doorway(world, { id, x, y, label, inZ = -4, outZ = 0, locked = null, onEnter = null }) {
  world.addInteractable({
    id: `${id}_in`, x, y, z: outZ, r: 1.2, door: 'in', level: true,
    prompt: () => (locked?.() ? locked() : `Pumasok: ${label}`),
    visible: (g) => Math.abs(g.player.pos.z - outZ) < 1.0,
    onUse: (g) => {
      if (locked?.()) {
        g.audio.play('fail', { volume: 0.4 });
        g.toast(locked());
        return;
      }
      g.player.enterDoor(x, inZ);
      g.audio.play('door_open', { volume: 0.7 });
      onEnter?.(g);
    },
  });
  world.addInteractable({
    id: `${id}_out`, x, y, z: inZ, r: 1.5, door: 'out',
    prompt: () => `Lumabas${label ? ` — ${label}` : ''}`,
    visible: (g) => g.player.pos.z < outZ - 1,
    onUse: (g) => {
      g.player.enterDoor(x, outZ);
      g.audio.play('door_close', { volume: 0.6 });
    },
  });
}

/** A lever / valve with a little indicator light. */
export function lever(b, x, y, z, color = '#d44a3a') {
  b.box(x, y + 0.55, z, 0.35, 1.1, 0.25, mat('metal', '#60656b'));
  b.box(x, y + 1.3, z + 0.05, 0.08, 0.6, 0.08, mat('metal', '#c8ccd0'), { rz: -0.45 });
  b.sphere(x + 0.15, y + 1.57, z + 0.05, 0.1, mat('painted_clean', color));
  b.box(x, y + 0.95, z + 0.14, 0.12, 0.12, 0.03, glow(color, 1.3), { shadow: false });
}

export function triangleMesh(w, h, material, z = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  mesh.position.z = z;
  return mesh;
}
