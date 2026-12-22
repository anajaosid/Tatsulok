// Sky, fog, lights, weather and floating particles. Moods are blended by the
// player's height so districts transition smoothly instead of switching.

import * as THREE from 'three';
import { QUALITY } from '../core/PixelRenderer.js';
import { damp, seeded } from '../core/util.js';

const C = (hex) => new THREE.Color(hex);

function mood(m) {
  return {
    ...m,
    skyTop: C(m.skyTop),
    skyBottom: C(m.skyBottom),
    fog: C(m.fog),
    hemiSky: C(m.hemiSky),
    hemiGround: C(m.hemiGround),
    sun: C(m.sun),
    grade: { ...m.grade, tint: C(m.grade.tint), lift: C(m.grade.lift) },
  };
}

export const MOODS = {
  ibaba: mood({
    skyTop: '#2f353d', skyBottom: '#7d8283', fog: '#5f6467', fogNear: 22, fogFar: 82,
    hemiSky: '#d2deea', hemiGround: '#6a5e52', hemi: 2.2, sun: '#d5e1f2', sunI: 1.3, rain: 1, motes: 0, moteColor: '#c8c8c8',
    grade: { saturation: 0.17, contrast: 1.08, exposure: 1.2, vignette: 0.62, tint: '#e8eef5', lift: '#070a0e' },
  }),
  under: mood({
    skyTop: '#040506', skyBottom: '#0e1215', fog: '#0a0e11', fogNear: 14, fogFar: 44,
    hemiSky: '#5d7384', hemiGround: '#1c150f', hemi: 0.75, sun: '#62788f', sunI: 0.35, rain: 0, motes: 0.7, moteColor: '#7d8a90',
    grade: { saturation: 0.14, contrast: 1.12, exposure: 1.0, vignette: 0.95, tint: '#e0eaef', lift: '#010204' },
  }),
  gitna: mood({
    skyTop: '#4d5e5e', skyBottom: '#adb5a4', fog: '#868f83', fogNear: 26, fogFar: 92,
    hemiSky: '#eef5e2', hemiGround: '#5e5c4c', hemi: 1.6, sun: '#f1f3da', sunI: 0.9, rain: 0.08, motes: 0.45, moteColor: '#e2e6c8',
    grade: { saturation: 0.66, contrast: 1.05, exposure: 1.02, vignette: 0.6, tint: '#eef6e6', lift: '#050704' },
  }),
  tuktok: mood({
    skyTop: '#3d8ff0', skyBottom: '#ffe3bd', fog: '#c4e2fb', fogNear: 46, fogFar: 170,
    hemiSky: '#fdfdff', hemiGround: '#a9c27c', hemi: 1.45, sun: '#fff0c4', sunI: 2.0, rain: 0, motes: 1, moteColor: '#ffc2d8',
    grade: { saturation: 1.42, contrast: 1.08, exposure: 1.04, vignette: 0.34, tint: '#fff7ec', lift: '#000000' },
  }),
  lab: mood({
    skyTop: '#0c1418', skyBottom: '#1d3138', fog: '#1b2c33', fogNear: 18, fogFar: 60,
    hemiSky: '#cfeaf2', hemiGround: '#27383e', hemi: 1.15, sun: '#cfeaf2', sunI: 0.4, rain: 0, motes: 0.2, moteColor: '#bfe8f0',
    grade: { saturation: 0.55, contrast: 1.1, exposure: 1.0, vignette: 0.75, tint: '#e2f5fa', lift: '#020507' },
  }),
  apex: mood({
    skyTop: '#241237', skyBottom: '#f2a15c', fog: '#8d5a63', fogNear: 30, fogFar: 120,
    hemiSky: '#ffe2bd', hemiGround: '#47304a', hemi: 1.2, sun: '#ffc98a', sunI: 1.4, rain: 0, motes: 0.6, moteColor: '#ffd98a',
    grade: { saturation: 1.0, contrast: 1.14, exposure: 1.0, vignette: 0.8, tint: '#fff0e2', lift: '#060208' },
  }),
};

/** Mood weights for a height in the triangle. */
export function moodsAt(y) {
  const ramp = (a, b) => Math.max(0, Math.min(1, (y - a) / (b - a)));
  if (y < -2) return [['under', 1 - ramp(-7, -2)], ['ibaba', ramp(-7, -2)]];
  if (y < 26) return [['ibaba', 1 - ramp(9, 26)], ['gitna', ramp(9, 26)]];
  if (y < 56) return [['gitna', 1 - ramp(40, 56)], ['tuktok', ramp(40, 56)]];
  return [['tuktok', 1 - ramp(68, 80)], ['apex', ramp(68, 80)]];
}

const SCRATCH = mood(structuredClone({
  skyTop: '#000000', skyBottom: '#000000', fog: '#000000', fogNear: 1, fogFar: 2, hemiSky: '#000000', hemiGround: '#000000', hemi: 1,
  sun: '#000000', sunI: 1, rain: 0, motes: 0, moteColor: '#ffffff',
  grade: { saturation: 1, contrast: 1, exposure: 1, vignette: 0.5, tint: '#ffffff', lift: '#000000' },
}));

const COLORS = ['skyTop', 'skyBottom', 'fog', 'hemiSky', 'hemiGround', 'sun'];
const NUMBERS = ['fogNear', 'fogFar', 'hemi', 'sunI', 'rain', 'motes'];

// Below the street the world dissolves into this darkness instead of the
// pale fog that used to turn the underside into a white void.
const VOID_TOP = new THREE.Color('#04050a');
const VOID_BOT = new THREE.Color('#080a10');
const VOID_FOG = new THREE.Color('#07090e');
const _v1 = new THREE.Color();
const _v2 = new THREE.Color();
const _v3 = new THREE.Color();
const mix = (a, b, t) => a + (b - a) * t;

export function blendMoods(list, out = SCRATCH) {
  for (const k of COLORS) out[k].setRGB(0, 0, 0);
  for (const k of NUMBERS) out[k] = 0;
  const g = out.grade;
  g.saturation = g.contrast = g.exposure = g.vignette = 0;
  g.tint.setRGB(0, 0, 0);
  g.lift.setRGB(0, 0, 0);
  let total = 0;
  for (const [, w] of list) total += w;
  let top = null;
  for (const [name, weight] of list) {
    const m = MOODS[name];
    const w = weight / total;
    if (!top || weight > top[1]) top = [name, weight];
    for (const k of COLORS) out[k].add(m[k].clone().multiplyScalar(w));
    for (const k of NUMBERS) out[k] += m[k] * w;
    g.saturation += m.grade.saturation * w;
    g.contrast += m.grade.contrast * w;
    g.exposure += m.grade.exposure * w;
    g.vignette += m.grade.vignette * w;
    g.tint.add(m.grade.tint.clone().multiplyScalar(w));
    g.lift.add(m.grade.lift.clone().multiplyScalar(w));
  }
  out.moteColor = MOODS[top[0]].moteColor;
  out.name = top[0];
  return out;
}

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = `
uniform vec3 top, bottom;
uniform float time, clouds;
varying vec3 vDir;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main() {
  float t = clamp(vDir.y * 2.2 + 0.25, 0.0, 1.0);
  vec3 col = mix(bottom, top, t);
  vec2 p = vDir.xz / max(0.15, vDir.y + 0.35) * 3.0 + vec2(time * 0.012, 0.0);
  float c = n(p * 1.7) * 0.6 + n(p * 4.3) * 0.4;
  col += vec3(smoothstep(0.55, 0.85, c)) * clouds * t;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class Environment {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.quality = QUALITY.medium;
    this.time = 0;
    this.mood = blendMoods([['ibaba', 1]]);
    this.boost = 1;
    this.flicker = 0;
    this.override = null;

    scene.fog = new THREE.Fog(0x5f6467, 22, 80);
    this.skyUniforms = { top: { value: C('#2f353d') }, bottom: { value: C('#7d8283') }, time: { value: 0 }, clouds: { value: 0.06 } };
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(380, 24, 16),
      new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    this.hemi = new THREE.HemisphereLight(0xc3d0de, 0x4d443c, 1.4);
    this.sun = new THREE.DirectionalLight(0xc9d6ea, 1);
    this.sun.position.set(-8, 16, 10);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    cam.left = -22;
    cam.right = 22;
    cam.top = 18;
    cam.bottom = -10;
    cam.near = 1;
    cam.far = 60;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.035;
    scene.add(this.hemi, this.sun, this.sun.target);

    this.points = [];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.PointLight(0xffffff, 0, 9, 1.6);
      scene.add(p);
      this.points.push(p);
    }
    this.lampTimer = 0;
    this.assigned = [];

    this.makeRain();
    this.makeMotes();
    this.makeBackdrops();
    this.makeUnderside();
    this.lightning = 0;
    this.nextThunder = 18;
    this.lastCamY = undefined;
  }

  setQuality(q) {
    this.quality = QUALITY[q] || QUALITY.medium;
    const size = this.quality.shadows;
    this.sun.castShadow = size > 0;
    if (size && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.points.forEach((p, i) => (p.visible = i < this.quality.lights));
    this.rainGeo.setDrawRange(0, Math.floor(this.rainCount * this.quality.particles) * 2);
    this.moteGeo.setDrawRange(0, Math.floor(this.moteCount * this.quality.particles));
  }

  makeRain() {
    this.rainCount = 1400;
    const pos = new Float32Array(this.rainCount * 6);
    const rnd = seeded(91);
    this.drops = [];
    for (let i = 0; i < this.rainCount; i++) this.drops.push([rnd() * 44 - 22, rnd() * 20 - 3, rnd() * 24 - 14, 14 + rnd() * 6]);
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: '#b9c6d4', transparent: true, opacity: 0.34, depthWrite: false });
    this.rain = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);

    this.splashCount = 90;
    const sp = new Float32Array(this.splashCount * 3);
    this.splashGeo = new THREE.BufferGeometry();
    this.splashGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.splashes = new THREE.Points(this.splashGeo, new THREE.PointsMaterial({ color: '#c6d2de', size: 0.07, transparent: true, opacity: 0.6, depthWrite: false }));
    this.splashes.frustumCulled = false;
    this.scene.add(this.splashes);
    this.splashT = 0;
  }

  makeMotes() {
    this.moteCount = 260;
    const pos = new Float32Array(this.moteCount * 3);
    const rnd = seeded(17);
    this.moteSeeds = [];
    for (let i = 0; i < this.moteCount; i++) this.moteSeeds.push([rnd() * 40 - 20, rnd() * 14, rnd() * 20 - 12, rnd() * 6.28]);
    this.moteGeo = new THREE.BufferGeometry();
    this.moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.moteMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.085, transparent: true, opacity: 0.7, depthWrite: false });
    this.motes = new THREE.Points(this.moteGeo, this.moteMat);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
  }

  makeBackdrops() {
    // Far silhouettes: instanced blocks with a few lit windows, one set per district.
    const rnd = seeded(404);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const quad = new THREE.PlaneGeometry(0.45, 0.55);
    const dummy = new THREE.Object3D();
    const layer = (y, color, winColor, winChance, { minH, maxH, count, z, width, slab = null }) => {
      const group = new THREE.Group();
      const blocks = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color }), count);
      const windows = [];
      for (let i = 0; i < count; i++) {
        const w = 3 + rnd() * 7;
        const h = minH + rnd() * (maxH - minH);
        const x = -width / 2 + (i / count) * width + rnd() * 5;
        const zz = z - rnd() * 14;
        dummy.position.set(x, y + h / 2 - 1, zz);
        dummy.scale.set(w, h, 2);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        blocks.setMatrixAt(i, dummy.matrix);
        for (let wy = 1; wy < h - 1; wy += 1.4)
          for (let wx = -w / 2 + 0.6; wx < w / 2 - 0.4; wx += 1.2) if (rnd() < winChance) windows.push([x + wx, y + wy, zz + 1.02]);
      }
      blocks.computeBoundingSphere();
      const lit = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ color: winColor }), windows.length || 1);
      windows.forEach(([wx, wy, wz], i) => {
        dummy.position.set(wx, wy, wz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lit.setMatrixAt(i, dummy.matrix);
      });
      lit.computeBoundingSphere();
      group.add(blocks, lit);
      if (slab) {
        // the underside of the district above
        const s = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: slab.color }));
        s.scale.set(slab.width, 2.6, 30);
        s.position.set(0, slab.y, -44);
        group.add(s);
        for (let x = -slab.width / 2; x < slab.width / 2; x += 9) {
          const beam = new THREE.Mesh(box, s.material);
          beam.scale.set(1.2, 2.2, 1.2);
          beam.position.set(x + rnd() * 3, slab.y - 2.2, -29.6);
          group.add(beam);
          const pipe = new THREE.Mesh(box, s.material);
          pipe.scale.set(0.25, 2 + rnd() * 6, 0.25);
          pipe.position.set(x + 4 + rnd() * 3, slab.y - 3 - rnd() * 2, -31);
          group.add(pipe);
        }
      }
      this.scene.add(group);
      return group;
    };
    this.backdrops = {
      ibaba: layer(-1, '#3c3f42', '#b59b6c', 0.045, { minH: 4, maxH: 17, count: 62, z: -34, width: 300, slab: { y: 27.6, color: '#24282c', width: 240 } }),
      gitna: layer(29, '#586058', '#e9f0c0', 0.2, { minH: 8, maxH: 24, count: 46, z: -36, width: 232, slab: { y: 57.6, color: '#3b443c', width: 156 } }),
      tuktok: layer(58, '#e9e4f4', '#8fd0ff', 0.25, { minH: 5, maxH: 15, count: 26, z: -46, width: 150 }),
    };
    // the capstone of the triangle, seen from the upper districts
    const cap = new THREE.Mesh(new THREE.ConeGeometry(30, 30, 3), new THREE.MeshPhongMaterial({ color: '#c9a24a', shininess: 80, specular: '#fff2b0', flatShading: true }));
    cap.position.set(0, 112, -52);
    cap.rotation.y = Math.PI;
    this.scene.add(cap);
    this.capstone = cap;

    // slanted outer walls of the triangle
    const wallMat = new THREE.MeshLambertMaterial({ color: '#4a4742' });
    const walls = new THREE.Group();
    const len = Math.hypot(175, 132);
    for (const side of [-1, 1]) {
      for (const [z, thick, off] of [[-9, 1.6, 2.2], [-26, 3.4, 6]]) {
        const beam = new THREE.Mesh(box, wallMat);
        beam.scale.set(len, thick, thick);
        beam.position.set(side * (170 / 2 + off), (112 - 16) / 2, z);
        beam.rotation.z = -side * Math.atan2(128, 170);
        walls.add(beam);
      }
      for (let i = 0; i < 26; i++) {
        const t = i / 26;
        const y = -10 + t * 118;
        const strut = new THREE.Mesh(box, wallMat);
        strut.scale.set(5.5, 0.6, 0.6);
        strut.position.set(side * ((170 * (112 - y)) / 128 + 4), y, -9);
        walls.add(strut);
      }
    }
    this.scene.add(walls);
    this.walls = walls;
  }

  /**
   * The belly of the triangle: a dark soffit under the street with pipes,
   * rebar, sagging wires, flickering service lamps and looping drips — plus
   * debris streaks that rush past while you fall, so the space below the
   * world reads as a deep shaft instead of an empty white void.
   */
  makeUnderside() {
    const rnd = seeded(77);
    const g = new THREE.Group();
    g.visible = false;
    const dummy = new THREE.Object3D();

    const slab = new THREE.Mesh(new THREE.BoxGeometry(256, 1.4, 48), new THREE.MeshBasicMaterial({ color: '#262a33' }));
    slab.position.set(0, -1.1, -4);
    g.add(slab);

    // damp stains on the concrete belly
    const stainGeo = new THREE.BoxGeometry(1, 1, 1);
    const stains = new THREE.InstancedMesh(stainGeo, new THREE.MeshBasicMaterial({ color: '#1a1d24' }), 46);
    for (let i = 0; i < 46; i++) {
      dummy.position.set(-122 + rnd() * 244, -1.83, -24 + rnd() * 44);
      dummy.scale.set(2 + rnd() * 6, 0.05, 1.5 + rnd() * 5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      stains.setMatrixAt(i, dummy.matrix);
    }
    stains.computeBoundingSphere();
    g.add(stains);

    // horizontal service pipes
    const pipeMat = new THREE.MeshBasicMaterial({ color: '#4a525e' });
    const rustMat = new THREE.MeshBasicMaterial({ color: '#6a4c34' });
    for (let i = 0; i < 14; i++) {
      const len = 26 + rnd() * 60;
      const r = 0.13 + rnd() * 0.2;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), rnd() < 0.4 ? rustMat : pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(-95 + rnd() * 190, -2.15 - rnd() * 1.3, -22 + rnd() * 40);
      g.add(pipe);
    }

    // hanging rebar / wire stubs
    const stubs = new THREE.InstancedMesh(stainGeo, new THREE.MeshBasicMaterial({ color: '#14161b' }), 70);
    for (let i = 0; i < 70; i++) {
      const h = 0.5 + rnd() * 2.1;
      dummy.position.set(-122 + rnd() * 244, -1.8 - h / 2, -24 + rnd() * 44);
      dummy.scale.set(0.06, h, 0.06);
      dummy.rotation.set(0, 0, (rnd() - 0.5) * 0.35);
      dummy.updateMatrix();
      stubs.setMatrixAt(i, dummy.matrix);
    }
    stubs.computeBoundingSphere();
    g.add(stubs);

    // long sagging wires
    const wires = new THREE.InstancedMesh(stainGeo, new THREE.MeshBasicMaterial({ color: '#101216' }), 26);
    for (let i = 0; i < 26; i++) {
      dummy.position.set(-115 + rnd() * 230, -2.5 - rnd() * 1.6, -22 + rnd() * 40);
      dummy.scale.set(7 + rnd() * 16, 0.04, 0.04);
      dummy.rotation.set(0, 0, (rnd() - 0.5) * 0.2);
      dummy.updateMatrix();
      wires.setMatrixAt(i, dummy.matrix);
    }
    wires.computeBoundingSphere();
    g.add(wires);

    // dim service lamps (their glow is animated in updateUnderside)
    this.lampGeo = new THREE.BoxGeometry(0.8, 0.2, 0.3);
    this.undersideLampMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const lamps = new THREE.InstancedMesh(this.lampGeo, this.undersideLampMat, 34);
    this.undersideLampPos = [];
    for (let i = 0; i < 34; i++) {
      const x = -120 + rnd() * 240;
      const z = -22 + rnd() * 42;
      dummy.position.set(x, -1.87, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      lamps.setMatrixAt(i, dummy.matrix);
      this.undersideLampPos.push({ phase: rnd() * 9, warm: rnd() < 0.75 });
      lamps.setColorAt(i, new THREE.Color(1, 0.75, 0.45));
    }
    lamps.instanceColor.setUsage(THREE.DynamicDrawUsage);
    lamps.computeBoundingSphere();
    this.undersideLamps = lamps;
    g.add(lamps);

    // looping water drips
    const dripCount = 70;
    this.dripSeeds = [];
    const dpos = new Float32Array(dripCount * 6);
    for (let i = 0; i < dripCount; i++) {
      this.dripSeeds.push({ x: -122 + rnd() * 244, z: -24 + rnd() * 44, t: rnd(), speed: 0.3 + rnd() * 0.5, top: -1.9, len: 0.5 + rnd() * 1.0 });
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    this.drips = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: '#8fa8bd', transparent: true, opacity: 0.7 }));
    this.drips.frustumCulled = false;
    g.add(this.drips);

    // debris streaks around the camera while falling
    const debCount = 90;
    this.debrisSeeds = [];
    const bpos = new Float32Array(debCount * 6);
    for (let i = 0; i < debCount; i++) {
      this.debrisSeeds.push({ nx: rnd() * 2 - 1, ny: rnd() * 2 - 1, z: 2 + rnd() * 11, s: 0.4 + rnd() });
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
    this.debris = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: '#a8a196', transparent: true, opacity: 0 }));
    this.debris.frustumCulled = false;
    g.add(this.debris);

    this.scene.add(g);
    this.underside = g;
  }

  updateUnderside(dt, camera, drop) {
    const camY = camera.position.y;
    const show = camY < 0.5 || drop > 2.5;
    this.underside.visible = show;
    if (show) {
      const dp = this.drips.geometry.attributes.position;
      for (let i = 0; i < this.dripSeeds.length; i++) {
        const d = this.dripSeeds[i];
        d.t += dt * d.speed;
        if (d.t > 1) {
          d.t = 0;
          d.x = -122 + Math.random() * 244;
          d.z = -24 + Math.random() * 44;
        }
        const y = d.top - d.t * 8;
        dp.setXYZ(i * 2, d.x, y, d.z);
        dp.setXYZ(i * 2 + 1, d.x, y + d.len, d.z);
      }
      dp.needsUpdate = true;

      const col = new THREE.Color();
      for (let i = 0; i < this.undersideLampPos.length; i++) {
        const l = this.undersideLampPos[i];
        const flick = 0.72 + 0.28 * Math.sin(this.time * 2.7 + l.phase) + (Math.random() < 0.008 ? -0.5 : 0);
        const f = Math.max(0.18, flick);
        if (l.warm) col.setRGB(1 * f, 0.74 * f, 0.42 * f);
        else col.setRGB(0.55 * f, 0.72 * f, 0.9 * f);
        this.undersideLamps.setColorAt(i, col);
      }
      this.undersideLamps.instanceColor.needsUpdate = true;
    }

    // debris rushing past while the camera drops
    const debK = Math.max(0, Math.min(1, (drop - 2.5) / 8));
    const deb = this.debris;
    deb.visible = debK > 0.03;
    if (deb.visible) {
      deb.material.opacity = debK * 0.8;
      const bp = deb.geometry.attributes.position;
      const cam = camera.position;
      const move = (1.4 + drop) * dt;
      for (let i = 0; i < this.debrisSeeds.length; i++) {
        const s = this.debrisSeeds[i];
        s.ny += move / 9;
        if (s.ny > 1) {
          s.ny -= 2;
          s.nx = Math.random() * 2 - 1;
          s.z = 2 + Math.random() * 11;
        }
        const x = cam.x + s.nx * 13;
        const y = cam.y + s.ny * 9;
        const z = cam.z - s.z;
        const len = 0.6 + s.s * (0.5 + drop * 0.18);
        bp.setXYZ(i * 2, x, y, z);
        bp.setXYZ(i * 2 + 1, x, y - len, z);
      }
      bp.needsUpdate = true;
    }
  }

  /** Used by story events: a moment where every light stutters. */
  shudder(seconds = 1.2) {
    this.flicker = Math.max(this.flicker, seconds);
  }

  update(dt, focus, camera, renderer, { indoor = false, grade = null, moodName = null } = {}) {
    this.time += dt;
    const list = moodName ? [[moodName, 1]] : moodsAt(focus.y);
    const m = (this.mood = blendMoods(list));
    const k = 1 - Math.exp(-3 * dt);
    const fog = this.scene.fog;
    // depth below the street: 0 at grade, 1 five units down
    const camY0 = camera.position.y;
    const drop0 = this.lastCamY === undefined ? 0 : (this.lastCamY - camY0) / Math.max(dt, 0.001);
    const voidK = Math.max(0, Math.min(1, -camY0 / 5)) * 0.97;
    // …and a fast descent darkens the world on its own (the fall)
    const fallK = Math.max(0, Math.min(0.9, (drop0 - 2) / 10));
    const darkK = Math.max(voidK, fallK);
    this.lastCamY = camY0;
    fog.color.lerp(_v1.copy(m.fog).lerp(VOID_FOG, darkK), k);
    fog.near = damp(fog.near, mix(m.fogNear, 2, darkK) + (indoor ? 8 : 0), 3, dt);
    fog.far = damp(fog.far, mix(m.fogFar, 52, darkK) + (indoor ? 20 : 0), 3, dt);
    this.skyUniforms.top.value.lerp(_v2.copy(m.skyTop).lerp(VOID_TOP, darkK), k);
    this.skyUniforms.bottom.value.lerp(_v3.copy(m.skyBottom).lerp(VOID_BOT, darkK), k);
    this.skyUniforms.time.value = this.time;
    this.skyUniforms.clouds.value = damp(this.skyUniforms.clouds.value, m.name === 'tuktok' ? 0.5 : m.name === 'under' ? 0 : 0.09, 2, dt);
    this.sky.position.copy(camera.position);

    this.flicker = Math.max(0, this.flicker - dt);
    const stutter = this.flicker > 0 ? (Math.random() < 0.3 ? 0.25 : 1) : 1;

    this.nextThunder -= dt;
    if (this.nextThunder < 0) {
      this.nextThunder = 26 + Math.random() * 40;
      if (m.rain > 0.5 && !indoor) {
        this.lightning = 0.35;
        this.onThunder?.();
      }
    }
    this.lightning = Math.max(0, this.lightning - dt);
    const flash = this.lightning > 0 ? (Math.sin(this.lightning * 60) > 0 ? 1.6 : 0.4) * (this.lightning / 0.35) : 0;

    this.hemi.color.lerp(m.hemiSky, k);
    this.hemi.groundColor.lerp(m.hemiGround, k);
    this.hemi.intensity = (damp(this.hemi.userData.base ?? m.hemi, m.hemi, 3, dt)) * stutter * this.boost * (1 - darkK * 0.32) + flash;
    this.hemi.userData.base = damp(this.hemi.userData.base ?? m.hemi, m.hemi, 3, dt);
    this.sun.color.lerp(m.sun, k);
    this.sun.intensity = (m.sunI * stutter * (indoor ? 0.55 : 1) + flash * 1.5) * (1 - darkK * 0.55);
    const sx = Math.round(focus.x * 2) / 2;
    const sy = Math.round(focus.y * 2) / 2;
    this.sun.position.set(sx - 9, sy + 18, 13);
    this.sun.target.position.set(sx, sy, -2);

    this.updateLamps(dt, focus, stutter);
    this.updateRain(dt, focus, indoor ? 0 : m.rain);
    this.updateMotes(dt, focus, m.motes, m.moteColor);

    this.backdrops.ibaba.visible = focus.y > -5 && focus.y < 22 && darkK < 0.45;
    this.backdrops.gitna.visible = focus.y > 12 && focus.y < 50 && darkK < 0.45;
    this.backdrops.tuktok.visible = focus.y > 44 && darkK < 0.45;
    this.capstone.visible = focus.y > 40;
    this.walls.visible = focus.y > -5 && darkK < 0.55;

    this.updateUnderside(dt, camera, drop0);

    renderer.updateGrade(grade || m.grade, dt);
  }

  updateLamps(dt, focus, stutter) {
    this.lampTimer -= dt;
    const n = this.quality.lights;
    if (this.lampTimer <= 0) {
      this.lampTimer = 0.25;
      const lamps = this.world.lamps();
      for (const l of lamps) l.d = (l.x - focus.x) ** 2 + ((l.y - focus.y - 2) * 1.4) ** 2 + (l.z < -2.5 && focus.z > -2 ? 30 : 0);
      lamps.sort((a, b) => a.d - b.d);
      this.assigned = lamps.slice(0, n);
    }
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i];
      const l = i < n ? this.assigned[i] : null;
      if (!l) {
        p.intensity = 0;
        continue;
      }
      p.position.set(l.x, l.y, l.z + 0.5);
      p.color.set(l.color);
      p.distance = l.range;
      let f = 1;
      if (l.flicker) {
        const t = this.time * 7 + l.x * 3.1;
        f = Math.sin(t) + Math.sin(t * 2.7) + Math.sin(t * 6.1) > 1.6 ? 0.25 : 1;
      }
      p.intensity = l.intensity * f * stutter * (l.off ? 0 : 1);
    }
  }

  updateRain(dt, focus, amount) {
    const visible = amount > 0.01;
    this.rain.visible = visible;
    this.splashes.visible = visible && focus.y < 6 && focus.y > -2;
    if (!visible) return;
    this.rainMat.opacity = 0.34 * Math.min(1, amount * 3);
    const pos = this.rainGeo.attributes.position;
    const count = Math.floor(this.rainCount * this.quality.particles * Math.min(1, amount + 0.02));
    this.rainGeo.setDrawRange(0, count * 2);
    for (let i = 0; i < count; i++) {
      const d = this.drops[i];
      d[1] -= d[3] * dt;
      if (d[1] < -4) d[1] += 20;
      const x = focus.x + ((((d[0] - focus.x) % 44) + 66) % 44) - 22;
      const y = focus.y + d[1];
      const z = d[2];
      pos.setXYZ(i * 2, x, y, z);
      pos.setXYZ(i * 2 + 1, x - 0.06, y + 0.55, z);
    }
    pos.needsUpdate = true;
    this.splashT -= dt;
    if (this.splashT < 0 && this.splashes.visible) {
      this.splashT = 0.09;
      const sp = this.splashGeo.attributes.position;
      for (let i = 0; i < this.splashCount; i++) sp.setXYZ(i, focus.x + Math.random() * 30 - 15, 0.04, Math.random() * 6 - 3.4);
      sp.needsUpdate = true;
    }
  }

  updateMotes(dt, focus, amount, color) {
    this.motes.visible = amount > 0.02;
    if (!this.motes.visible) return;
    this.moteMat.color.set(color);
    this.moteMat.opacity = 0.7 * Math.min(1, amount * 2);
    const pos = this.moteGeo.attributes.position;
    const count = Math.floor(this.moteCount * this.quality.particles);
    const petals = color === MOODS.tuktok.moteColor;
    for (let i = 0; i < count; i++) {
      const s = this.moteSeeds[i];
      const t = this.time;
      const fall = petals ? (t * 0.55 + s[3]) % 14 : 0;
      const x = focus.x + ((((s[0] + Math.sin(t * 0.3 + s[3]) * 1.4 - focus.x + (petals ? t * 0.4 : 0)) % 40) + 60) % 40) - 20;
      const y = focus.y - 1 + ((s[1] - fall + Math.sin(t * 0.5 + s[3]) * 0.5 + 28) % 14);
      pos.setXYZ(i, x, y, s[2]);
    }
    pos.needsUpdate = true;
  }
}
