// Collects static geometry and merges it per material and per 30-unit chunk,
// keeping draw calls low while still letting the renderer cull off-screen parts.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { TEXEL, signTexture } from './textures.js';

const CHUNK = 30;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3(1, 1, 1);
const _p = new THREE.Vector3();

/** Box geometry whose UVs keep a constant texel density (and align in world space). */
export function boxGeometry(w, h, d, texW = 32, texH = 32, ox = 0, oy = 0, oz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const faces = [
    [d, h, oz - d / 2, oy - h / 2],
    [d, h, -oz - d / 2, oy - h / 2],
    [w, d, ox - w / 2, -oz - d / 2],
    [w, d, ox - w / 2, oz - d / 2],
    [w, h, ox - w / 2, oy - h / 2],
    [w, h, -ox - w / 2, oy - h / 2],
  ];
  for (let f = 0; f < 6; f++) {
    const [fw, fh, u0, v0] = faces[f];
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, ((u0 + uv.getX(k) * fw) * TEXEL) / texW, ((v0 + uv.getY(k) * fh) * TEXEL) / texH);
    }
  }
  return g;
}

export function scaleUV(geometry, su, sv) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geometry;
}

export class Builder {
  /** @param {THREE.Object3D} root  @param {object} data world group record */
  constructor(root, data) {
    this.root = root;
    this.data = data;
    this.buckets = new Map();
  }

  add(geometry, material, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, scale = null, shadow = true, receive = true } = {}) {
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    if (scale) _s.set(...scale);
    else _s.set(1, 1, 1);
    _m.compose(_p, _q, _s);
    geometry.applyMatrix4(_m);
    const chunk = Math.floor(x / CHUNK);
    const key = `${material.uuid}|${chunk}|${shadow ? 1 : 0}|${receive ? 1 : 0}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { material, shadow, receive, list: [] }));
    b.list.push(geometry);
  }

  /** Centered box. */
  box(x, y, z, w, h, d, material, opts = {}) {
    const tex = material.map?.userData || { w: 32, h: 32 };
    const g = boxGeometry(w, h, d, tex.w, tex.h, x, y, z);
    this.add(g, material, x, y, z, opts);
  }

  /** Box from corner coordinates. */
  block(x0, x1, y0, y1, z0, z1, material, opts = {}) {
    this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, material, opts);
  }

  plane(x, y, z, w, h, material, opts = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    const tex = material.map?.userData || { w: 32, h: 32 };
    scaleUV(g, (w * TEXEL) / tex.w, (h * TEXEL) / tex.h);
    this.add(g, material, x, y, z, { shadow: false, ...opts });
  }

  cyl(x, y, z, rTop, rBottom, h, material, { seg = 8, open = false, ...opts } = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open);
    const tex = material.map?.userData || { w: 32, h: 32 };
    scaleUV(g, (Math.PI * (rTop + rBottom) * TEXEL) / tex.w, (h * TEXEL) / tex.h);
    this.add(g, material, x, y, z, opts);
  }

  sphere(x, y, z, r, material, { seg = 10, ...opts } = {}) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
    scaleUV(g, (r * 6 * TEXEL) / 32, (r * 3 * TEXEL) / 32);
    this.add(g, material, x, y, z, opts);
  }

  /** Thin line segment (wires, ropes, rails) as a stretched box. */
  line(x0, y0, z0, x1, y1, z1, thickness, material, opts = {}) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const g = new THREE.BoxGeometry(len, thickness, thickness);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx, dy, dz).normalize());
    g.applyQuaternion(q);
    this.add(g, material, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { shadow: false, ...opts });
  }

  /** Flat sign with painted pixel text; returns the mesh (not merged). */
  sign(x, y, z, lines, { h = 0.8, ry = 0, rz = 0, lit = false, dynamic = false, parent = null, ...style } = {}) {
    const s = signTexture(lines, style);
    const w = (h * s.width) / s.height;
    const material = lit
      ? new THREE.MeshBasicMaterial({ map: s.texture, transparent: !style.bg && style.bg !== undefined })
      : new THREE.MeshLambertMaterial({ map: s.texture, transparent: style.bg === null });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, ry, rz);
    mesh.receiveShadow = true;
    mesh.userData.sign = true;
    if (!dynamic) mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    (parent || this.root).add(mesh);
    return mesh;
  }

  solid(x0, x1, y0, y1, z0 = -1.2, z1 = 1.2) {
    const s = { x0, x1, y0, y1, z0, z1 };
    this.data.solids.push(s);
    return s;
  }

  lamp(x, y, z, color = '#ffcc88', intensity = 14, range = 11, opts = {}) {
    const l = { x, y, z, color: new THREE.Color(color), intensity, range, ...opts };
    this.data.lamps.push(l);
    return l;
  }

  /** Merge buckets into meshes. */
  finalize() {
    for (const { material, shadow, receive, list } of this.buckets.values()) {
      let geometries = list;
      if (list.some((g) => !g.index)) geometries = list.map((g) => (g.index ? g.toNonIndexed() : g));
      const merged = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
      if (!merged) {
        console.warn('merge failed', material);
        continue;
      }
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = shadow && !material.transparent;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      this.root.add(mesh);
      if (geometries.length > 1) for (const g of geometries) g.dispose();
    }
    this.buckets.clear();
  }
}
