// Registry of everything physical in the triangle: groups (districts), rails
// (stairs and ladders), areas, facades, rotating modules and interactables.

import * as THREE from 'three';
import { Builder } from './kit/Builder.js';
import { damp, easeInOut } from '../core/util.js';

export const LEVELS = { under: -10, ibaba: 0, gitna: 30, lab: 47, tuktok: 60, apex: 82 };
export const TRIANGLE = { apexY: 112, baseY: -16, halfBase: 170 };
export const wallX = (y) => (TRIANGLE.halfBase * (TRIANGLE.apexY - y)) / (TRIANGLE.apexY - TRIANGLE.baseY);

export class World {
  constructor(scene, game) {
    this.scene = scene;
    this.game = game;
    this.groups = new Map();
    this.nodes = new Map();
    this.rails = [];
    this.areas = [];
    this.depthZones = [];
    this.interactables = [];
    this.facades = [];
    this.modules = new Map();
    this.jets = [];
    this.movers = [];
    this.active = new Set();
    this.activeKey = '';
  }

  createGroup(name) {
    const root = new THREE.Group();
    root.name = name;
    this.scene.add(root);
    const data = { name, root, solids: [], lamps: [] };
    data.builder = new Builder(root, data);
    this.groups.set(name, data);
    return data;
  }

  finalize() {
    for (const g of this.groups.values()) g.builder.finalize();
  }

  addNode(id, x, y, z, group = 'stairs') {
    this.nodes.set(id, { id, x, y, z, group });
  }

  addRail(a, b, type = 'stair', opts = {}) {
    const rail = { a, b, type, group: opts.group || this.nodes.get(a).group, ...opts };
    this.rails.push(rail);
    return rail;
  }

  addArea(area) {
    this.areas.push(area);
    return area;
  }

  addDepthZone(zone) {
    this.depthZones.push(zone);
  }

  addInteractable(it) {
    this.interactables.push({ z: 0, r: 1.3, ...it });
    return this.interactables[this.interactables.length - 1];
  }

  removeInteractable(id) {
    this.interactables = this.interactables.filter((i) => i.id !== id);
  }

  addFacade(f) {
    f.opacity = 1;
    this.facades.push(f);
    return f;
  }

  /**
   * A rotating piece of the structure. `angles[s]` is its rotation in state s,
   * `solids[s]` are its colliders in that state.
   */
  addModule({ id, group, pivot, angles, solids = [[], []], level = 'ibaba', parentGroup }) {
    group.position.set(...pivot);
    const parent = this.groups.get(parentGroup || level);
    (parent?.root || this.scene).add(group);
    const m = { id, group, pivot, angles, solids, level: parentGroup || level, state: 0, anim: null };
    group.rotation.z = angles[0];
    this.modules.set(id, m);
    return m;
  }

  moduleState(id) {
    return this.modules.get(id)?.state ?? 0;
  }

  /** Rotate a module to a state. Returns a promise resolved when finished. */
  setModule(id, state, { duration = 3.5, instant = false } = {}) {
    const m = this.modules.get(id);
    if (!m) return Promise.resolve();
    const from = m.group.rotation.z;
    const to = m.angles[state];
    m.state = state;
    if (instant || duration <= 0) {
      m.group.rotation.z = to;
      m.anim = null;
      return Promise.resolve();
    }
    m.anim?.resolve();
    return new Promise((resolve) => {
      m.anim = { from, to, t: 0, duration, resolve };
    });
  }

  addWaterJet(parent, x, y, z) {
    const count = 60;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfefff', size: 0.07, transparent: true, opacity: 0.85 }));
    points.frustumCulled = false;
    parent.add(points);
    this.jets.push({ points, x, y, z, seeds: Array.from({ length: count }, () => [Math.random() * 6.28, Math.random()]) });
  }

  setActiveGroups(names) {
    const key = names.join(',');
    if (key === this.activeKey) return;
    this.activeKey = key;
    this.active = new Set(names);
    for (const g of this.groups.values()) g.root.visible = this.active.has(g.name);
  }

  /** Colliders that currently matter. */
  *solids() {
    for (const name of this.active) {
      const g = this.groups.get(name);
      if (g) yield* g.solids;
    }
    for (const m of this.modules.values()) {
      if (!this.active.has(m.level) || m.anim) continue;
      yield* m.solids[m.state] || [];
    }
  }

  lamps() {
    const out = [];
    for (const name of this.active) {
      const g = this.groups.get(name);
      if (g) out.push(...g.lamps);
    }
    return out;
  }

  railUsable(rail) {
    const flags = this.game.state?.flags || {};
    if (rail.flag && !flags[rail.flag]) return false;
    if (rail.module && (this.moduleState(rail.module) !== rail.moduleState || this.modules.get(rail.module)?.anim)) return false;
    return true;
  }

  /** If a node within radius has rails that all exist but are locked (flag not
   *  set yet), return one of those rails — otherwise null. Lets the game
   *  explain "why can't I climb" instead of failing silently. */
  blockedRailNear(x, y, radius = 0.75) {
    for (const node of this.nodes.values()) {
      if (Math.hypot(node.x - x, node.y - y) > radius) continue;
      let hasRail = false;
      let blocked = null;
      for (const rail of this.rails) {
        if (rail.a !== node.id && rail.b !== node.id) continue;
        hasRail = true;
        if (this.railUsable(rail)) return null; // something rideable right here
        if (!blocked) blocked = rail;
      }
      if (hasRail && blocked) return blocked;
    }
    return null;
  }

  railsAt(nodeId) {
    const node = this.nodes.get(nodeId);
    const out = [];
    for (const rail of this.rails) {
      if (rail.a !== nodeId && rail.b !== nodeId) continue;
      if (!this.railUsable(rail)) continue;
      const other = this.nodes.get(rail.a === nodeId ? rail.b : rail.a);
      out.push({ rail, other, up: other.y > node.y + 0.1, down: other.y < node.y - 0.1, dx: Math.sign(Math.round(other.x - node.x)) });
    }
    return out;
  }

  nodeNear(x, y, radius = 0.7) {
    let best = null;
    let bd = radius;
    for (const node of this.nodes.values()) {
      if (Math.abs(node.y - y) > 0.35) continue;
      const d = Math.abs(node.x - x);
      if (d < bd && this.railsAt(node.id).length) {
        bd = d;
        best = node;
      }
    }
    return best;
  }

  depthZoneAt(x, y) {
    // zones may declare an explicit y band (y0/y1); otherwise the classic
    // ±1.2 m tolerance around z.y applies
    return this.depthZones.find((z) => {
      if (x < z.x0 || x > z.x1) return false;
      const y0 = z.y0 ?? z.y - 1.2;
      const y1 = z.y1 ?? z.y + 1.2;
      return y >= y0 && y <= y1;
    }) || null;
  }

  areaAt(x, y, z = 0) {
    let best = null;
    for (const a of this.areas) {
      if (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1) continue;
      if (a.zMax !== undefined && z > a.zMax) continue;
      if (!best || a.x1 - a.x0 < best.x1 - best.x0) best = a;
    }
    return best;
  }

  update(dt, time, player) {
    for (const m of this.modules.values()) {
      if (!m.anim) continue;
      const a = m.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.duration);
      const wobble = Math.sin(k * 40) * 0.006 * (1 - k);
      m.group.rotation.z = a.from + (a.to - a.from) * easeInOut(k) + wobble;
      if (k >= 1) {
        m.group.rotation.z = a.to;
        m.anim = null;
        a.resolve();
      }
    }
    for (const f of this.facades) {
      const inside = player && (f.test ? f.test(player) : player.x > f.x0 && player.x < f.x1 && Math.abs(player.y - f.y) < 1.5 && player.z < f.z);
      const goal = inside ? f.min ?? 0.05 : 1;
      if (Math.abs(f.opacity - goal) > 0.005) {
        f.opacity = damp(f.opacity, goal, 7, dt);
        f.group.traverse((o) => {
          if (o.isMesh) {
            o.material.opacity = f.opacity;
            o.material.depthWrite = f.opacity > 0.6;
          }
        });
        f.group.visible = f.opacity > 0.07;
      }
    }
    for (const j of this.jets) {
      const pos = j.points.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const [angle, phase] = j.seeds[i];
        const t = (time * 0.9 + phase) % 1;
        const r = t * 0.62;
        pos.setXYZ(i, j.x + Math.cos(angle) * r, j.y + t * 1.3 - t * t * 2.2, j.z + Math.sin(angle) * r);
      }
      pos.needsUpdate = true;
    }
    for (const m of this.movers) m(dt, time);
  }
}
