// Shared materials (cached) so static geometry can be merged efficiently.

import * as THREE from 'three';
import { texture } from './textures.js';

const cache = new Map();

function cached(key, make) {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m;
}

/** Lambert material: texture name + tint. */
export function mat(tex = 'grain', color = '#ffffff', opts = {}) {
  const key = `l|${tex}|${color}|${JSON.stringify(opts)}`;
  return cached(key, () => {
    const m = new THREE.MeshLambertMaterial({ map: texture(tex), color: new THREE.Color(color), ...opts });
    m.userData.tex = tex;
    return m;
  });
}

/** Self-lit surfaces: windows, lamps, screens. */
export function glow(color = '#ffd99a', intensity = 1, opts = {}) {
  const key = `g|${color}|${intensity}|${JSON.stringify(opts)}`;
  return cached(key, () => {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const m = new THREE.MeshBasicMaterial({ color: c, fog: true, ...opts });
    m.userData.tex = 'grain';
    return m;
  });
}

/** Glossy surface (polished stone, glass, wet floor). */
export function gloss(tex = 'marble', color = '#ffffff', shininess = 60, opts = {}) {
  const key = `p|${tex}|${color}|${shininess}|${JSON.stringify(opts)}`;
  return cached(key, () => {
    const m = new THREE.MeshPhongMaterial({
      map: texture(tex),
      color: new THREE.Color(color),
      shininess,
      specular: new THREE.Color('#555555'),
      ...opts,
    });
    m.userData.tex = tex;
    return m;
  });
}

/** Additive translucent glow used for light cones and halos. */
export function additive(color = '#ffcf80', opacity = 0.08) {
  const key = `a|${color}|${opacity}`;
  return cached(key, () => new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  }));
}

/** Vertex-colored material with a subtle pixel grain, used by characters. */
export function vertexMaterial() {
  return cached('vertex', () => new THREE.MeshLambertMaterial({ map: texture('grain'), vertexColors: true }));
}
