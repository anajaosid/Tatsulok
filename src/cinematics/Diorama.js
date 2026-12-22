// The whole triangle seen from outside: used by the title screen, the intro and
// the endings. It can breathe, shift, break its spine or unfold into flat land.

import * as THREE from 'three';
import { seeded, damp } from '../core/util.js';
import { MOODS } from '../world/Environment.js';

const HALF = 10;
const HEIGHT = 15;
const widthAt = (y) => HALF * (1 - y / HEIGHT);
const _rainDir = new THREE.Vector3();

function prism(y0, y1, depth, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-widthAt(y0), y0);
  shape.lineTo(widthAt(y0), y0);
  shape.lineTo(widthAt(y1), y1);
  shape.lineTo(-widthAt(y1), y1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, material);
}

export class Diorama {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#232830', 40, 90);
    this.scene.background = new THREE.Color('#1d222a');
    this.camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.5, 300);
    this.camPos = new THREE.Vector3(0, 7, 36);
    this.camLook = new THREE.Vector3(0, 6, 0);
    this.goalPos = this.camPos.clone();
    this.goalLook = this.camLook.clone();
    this.time = 0;
    this.breathe = 0.3;
    this.shadows = 0.3;
    this.broken = 0;
    this.flat = 0;
    this.target = { broken: 0, flat: 0, shadows: 0.3, breathe: 0.3, sun: 0, falling: 0 };
    this.fallAmt = 0;
    this.sunAmt = 0;
    this.build();
  }

  build() {
    const rnd = seeded(2024);
    const hemi = new THREE.HemisphereLight('#aebfd8', '#2a2420', 1.5);
    const sun = new THREE.DirectionalLight('#ffe4b8', 1.8);
    sun.position.set(-8, 18, 14);
    this.scene.add(hemi, sun);
    this.hemi = hemi;
    this.sunLight = sun;

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.bands = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    this.bands.forEach((b) => this.root.add(b));

    const bandDefs = [
      { y0: 0, y1: 5, body: '#3c3e40', trim: '#5c5e60', win: ['#c9a86a'], chance: 0.12, extra: '#55524c' },
      { y0: 5, y1: 10, body: '#4c554a', trim: '#6e786a', win: ['#e8f0c0', '#cfe0d0'], chance: 0.45, extra: '#6a735f' },
      { y0: 10, y1: 14, body: '#e8ddcc', trim: '#ffffff', win: ['#4fb8ff', '#ffd23f', '#ff6a88'], chance: 0.7, extra: '#7ac26a' },
    ];
    const winGeo = new THREE.BoxGeometry(0.22, 0.28, 0.05);
    const dummy = new THREE.Object3D();
    bandDefs.forEach((def, i) => {
      const band = this.bands[i];
      const body = prism(def.y0, def.y1 - 0.15, 3, new THREE.MeshLambertMaterial({ color: def.body }));
      band.add(body);
      const floor = prism(def.y1 - 0.15, def.y1, 3.6, new THREE.MeshLambertMaterial({ color: def.trim }));
      band.add(floor);
      // windows
      const perColor = def.win.map(() => []);
      for (let y = def.y0 + 0.4; y < def.y1 - 0.45; y += 0.62) {
        const w = widthAt(y + 0.3) - 0.35;
        for (let x = -w; x < w; x += 0.48) {
          if (Math.abs(x) < 0.7) continue;
          if (rnd() < def.chance) perColor[Math.floor(rnd() * def.win.length)].push([x, y, 1.52]);
        }
      }
      def.win.forEach((color, k) => {
        const list = perColor[k];
        const mesh = new THREE.InstancedMesh(winGeo, new THREE.MeshBasicMaterial({ color }), Math.max(1, list.length));
        list.forEach(([x, y, z], j) => {
          dummy.position.set(x, y, z);
          dummy.updateMatrix();
          mesh.setMatrixAt(j, dummy.matrix);
        });
        mesh.count = list.length;
        band.add(mesh);
      });
      // little buildings leaning on the face of each level
      const houseMat = new THREE.MeshLambertMaterial({ color: def.extra });
      for (let k = 0; k < (i === 2 ? 10 : 22); k++) {
        const y = def.y0;
        const x = (rnd() * 2 - 1) * (widthAt(y) - 0.6);
        const h = 0.3 + rnd() * 0.8;
        const house = new THREE.Mesh(new THREE.BoxGeometry(0.4 + rnd() * 0.5, h, 0.5), houseMat);
        house.position.set(x, y + h / 2, 1.75 + rnd() * 0.3);
        band.add(house);
      }
      if (i === 2) {
        const green = new THREE.MeshLambertMaterial({ color: '#3fae4a' });
        const pink = new THREE.MeshLambertMaterial({ color: '#ff5a8a' });
        for (let k = 0; k < 18; k++) {
          const x = (rnd() * 2 - 1) * (widthAt(def.y0) - 0.5);
          const tree = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rnd() * 0.1, 8, 6), rnd() < 0.7 ? green : pink);
          tree.position.set(x, def.y0 + 0.25, 2.05);
          band.add(tree);
        }
      }
    });
    // capstone
    const cap = new THREE.Mesh(new THREE.ConeGeometry(widthAt(14) * 1.25, 1.6, 3), new THREE.MeshPhongMaterial({ color: '#d7ae3a', shininess: 120, specular: '#fff6c0', emissive: '#3a2a00', flatShading: true }));
    cap.position.set(0, 14.8, 0);
    cap.rotation.y = Math.PI;
    this.bands[2].add(cap);
    this.cap = cap;

    // the central staircase
    this.spine = new THREE.Group();
    const stairMat = new THREE.MeshLambertMaterial({ color: '#c24a38', emissive: '#3a0d08' });
    let y = 0.1;
    let dir = 1;
    while (y < 13.6) {
      const steps = 6;
      for (let s = 0; s < steps; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.45), stairMat);
        step.position.set(dir * (-0.5 + (s * 1) / (steps - 1)), y, 1.68);
        this.spine.add(step);
        y += 0.19;
      }
      const landing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.5), stairMat);
      landing.position.set(dir * 0.6, y - 0.12, 1.68);
      this.spine.add(landing);
      dir = -dir;
    }
    this.root.add(this.spine);

    // tiny people climbing (and falling from) the staircase
    this.walkerGroup = new THREE.Group();
    this.root.add(this.walkerGroup);
    this.walkers = [];
    const wcolors = ['#2a2a30', '#3a332c', '#2f3a44', '#443a2f', '#33303a', '#4a3f38'];
    for (let i = 0; i < 9; i++) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.2), new THREE.MeshLambertMaterial({ color: wcolors[i % wcolors.length] }));
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), new THREE.MeshLambertMaterial({ color: '#1a1412' }));
      head.position.y = 0.34;
      body.add(head);
      this.walkerGroup.add(body);
      this.walkers.push({ mesh: body, t: (i / 9 + rnd() * 0.06) % 1, speed: 0.016 + rnd() * 0.014, phase: rnd(), falling: false, vy: 0, fallT: 0 });
    }

    // foundation and what lies under it
    const base = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 1, 0.8, 4.4), new THREE.MeshLambertMaterial({ color: '#4a443d' }));
    base.position.y = -0.4;
    this.root.add(base);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(90, 6, 6), new THREE.MeshLambertMaterial({ color: '#1c1a19' }));
    ground.position.set(0, -4, -3);
    this.root.add(ground);
    this.tendrils = [];
    const tMat = new THREE.MeshBasicMaterial({ color: '#050305', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 16; i++) {
      const pts = [];
      let x = (i / 15) * 18 - 9;
      for (let k = 0; k < 6; k++) pts.push(new THREE.Vector3(x + Math.sin(k + i) * 0.7, -0.6 - k * 0.75, 0.4));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.2 - (i % 3) * 0.04, 6), tMat);
      mesh.userData.base = i;
      this.root.add(mesh);
      this.tendrils.push(mesh);
    }
    // the eye beneath
    this.eye = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.CircleGeometry(1.3, 3), new THREE.MeshBasicMaterial({ color: '#8a1020', transparent: true }));
    iris.rotation.z = Math.PI / 2;
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.45, 3), new THREE.MeshBasicMaterial({ color: '#000000' }));
    pupil.rotation.z = -Math.PI / 2;
    pupil.position.z = 0.02;
    this.eye.add(iris, pupil);
    this.eye.position.set(0, -3.3, 0.6);
    this.root.add(this.eye);

    // the flat world beyond the walls (ending C)
    this.meadow = new THREE.Group();
    const grass = new THREE.Mesh(new THREE.BoxGeometry(80, 0.4, 20), new THREE.MeshLambertMaterial({ color: '#6fae4f' }));
    grass.position.set(0, -0.6, -2);
    this.meadow.add(grass);
    const trunk = new THREE.MeshLambertMaterial({ color: '#6a4a2a' });
    const leaf = new THREE.MeshLambertMaterial({ color: '#3f8a3a' });
    const red = new THREE.MeshLambertMaterial({ color: '#e8192c' });
    const roofs = ['#b8523a', '#d9a13a', '#4a7fa8', '#7a9a5a'].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const wall = new THREE.MeshLambertMaterial({ color: '#efe4cc' });
    for (let k = 0; k < 40; k++) {
      const x = (rnd() * 2 - 1) * 24;
      const z = rnd() * 6 - 5;
      if (rnd() < 0.5) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.8, 6), trunk);
        t.position.set(x, 0, z);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.45 + rnd() * 0.3, 8, 6), leaf);
        l.position.set(x, 0.7, z);
        this.meadow.add(t, l);
      } else {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.8), wall);
        h.position.set(x, -0.05, z);
        const r = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 4), roofs[k % 4]);
        r.position.set(x, 0.55, z);
        r.rotation.y = Math.PI / 4;
        this.meadow.add(h, r);
      }
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), red);
      f.position.set((rnd() * 2 - 1) * 16, -0.32, rnd() * 5);
      this.meadow.add(f);
    }
    this.sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff0b0', fog: false }));
    this.sunBall.position.set(14, 16, -20);
    this.meadow.add(this.sunBall);
    this.meadow.visible = false;
    this.scene.add(this.meadow);

    // Rain that always fills the frame: drops live in normalized view space
    // (nx, ny in -1..1, depth jitter) and are re-projected in front of the
    // camera every frame, so zooming out never reveals a floating rain patch.
    const drops = 520;
    const pos = new Float32Array(drops * 6);
    this.drops = Array.from({ length: drops }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd()]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#a9bccf', transparent: true, opacity: 0.28, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  view(pos, look, snap = false) {
    this.goalPos.set(...pos);
    this.goalLook.set(...look);
    if (snap) {
      this.camPos.copy(this.goalPos);
      this.camLook.copy(this.goalLook);
    }
  }

  setState(patch, snap = false) {
    Object.assign(this.target, patch);
    if (snap) {
      this.broken = this.target.broken;
      this.flat = this.target.flat;
      this.shadows = this.target.shadows;
      this.breathe = this.target.breathe;
      this.sunAmt = this.target.sun;
      this.fallAmt = this.target.falling ?? 0;
    }
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    const k = 0.55;
    this.broken = damp(this.broken, this.target.broken, k, dt);
    this.flat = damp(this.flat, this.target.flat, k * 0.7, dt);
    this.shadows = damp(this.shadows, this.target.shadows, 1, dt);
    this.breathe = damp(this.breathe, this.target.breathe, 1, dt);
    this.sunAmt = damp(this.sunAmt, this.target.sun, 0.5, dt);
    this.camPos.lerp(this.goalPos, 1 - Math.exp(-0.6 * dt));
    this.camLook.lerp(this.goalLook, 1 - Math.exp(-0.8 * dt));
    const aspectComp = Math.max(1, 1.5 / Math.max(0.5, this.camera.aspect));
    this.camera.position.copy(this.camPos).sub(this.camLook).multiplyScalar(aspectComp).add(this.camLook);
    this.camera.position.x += Math.sin(t * 0.11) * 1.2;
    this.camera.lookAt(this.camLook);

    const pulse = Math.sin(t * 0.9) * 0.008 * this.breathe + Math.sin(t * 0.31) * 0.01 * this.breathe;
    this.root.scale.set(1 + pulse, 1 - pulse, 1);
    this.root.rotation.z = Math.sin(t * 0.23) * 0.004 * this.breathe;

    // breaking: the levels slide apart, the spine snaps
    const b = this.broken;
    this.bands[0].position.set(-b * 0.6, 0, 0);
    this.bands[1].position.set(b * 1.4, -b * 1.2, 0);
    this.bands[1].rotation.z = -b * 0.08;
    this.bands[2].position.set(-b * 2.2, -b * 3.4, 0);
    this.bands[2].rotation.z = b * 0.19;
    this.spine.children.forEach((step, i) => {
      step.userData.y ??= step.position.y;
      step.userData.x ??= step.position.x;
      const fall = Math.max(0, b * (step.userData.y - 2)) * (1 + (i % 5) * 0.15);
      step.position.y = step.userData.y - Math.min(step.userData.y, fall);
      step.position.x = step.userData.x + b * Math.sin(i * 1.7) * 2;
      step.rotation.z = b * Math.sin(i * 2.3) * 2;
    });

    // unfolding: the walls sink away and there is flat land with a real sun
    const f = this.flat;
    this.meadow.visible = f > 0.03;
    if (this.meadow.visible) this.meadow.position.y = -(1 - f) * 4;
    this.root.position.y = -f * 16;
    this.rain.visible = f < 0.4 && this.sunAmt < 0.5;
    const bg = this.scene.background;
    bg.set('#1d222a').lerp(MOODS.tuktok.skyTop, Math.max(f, this.sunAmt * 0.6));
    this.scene.fog.color.copy(bg);
    this.hemi.intensity = 1.5 + Math.max(f, this.sunAmt) * 1.2;
    this.sunLight.intensity = 1.8 + Math.max(f, this.sunAmt) * 1.5;

    this.tendrils.forEach((m) => {
      const i = m.userData.base;
      m.position.y = -0.2 + Math.sin(t * 0.8 + i) * 0.12 * (1 + this.shadows) - (1 - this.shadows) * 1.5;
      m.scale.y = 0.6 + this.shadows * 0.6 + Math.sin(t * 1.3 + i * 2) * 0.05;
    });
    this.eye.children[0].material.opacity = Math.max(0, this.shadows - 0.5) * 2 * (1 - f);
    this.eye.visible = this.shadows > 0.55 && f < 0.5;
    this.eye.scale.set(1, Math.max(0.05, Math.min(1, Math.sin(t * 0.37) * 3 + 2.2)), 1);

    // walkers on the staircase
    this.fallAmt = damp(this.fallAmt, this.target.falling ?? 0, 1.1, dt);
    for (const w of this.walkers) {
      if (!w.falling) {
        w.t += w.speed * dt;
        if (w.t > 1) w.t -= 1;
        const u = (w.t * 10) % 1;
        const dir = Math.floor(w.t * 10) % 2 === 0 ? 1 : -1;
        w.mesh.position.set(dir * (u * 1.1 - 0.55), w.t * 13.2 + 0.35, 1.72);
        w.mesh.rotation.z = 0;
        if (this.fallAmt > 0.7 && w.phase < 0.55) {
          w.falling = true;
          w.vy = -0.5 - w.phase;
          w.fallT = 0;
        }
      } else {
        w.vy -= dt * 14;
        w.mesh.position.y += w.vy * dt;
        w.mesh.position.x += Math.sin(w.phase * 20 + w.fallT * 3) * dt * 1.4;
        w.mesh.rotation.z += dt * (2 + w.phase * 3);
        w.fallT += dt;
        if (w.fallT > 2.4 || this.fallAmt < 0.15) {
          w.falling = false;
          w.t = w.phase;
          w.mesh.rotation.z = 0;
        }
      }
    }
    this.walkerGroup.visible = this.fallAmt > 0.01 || this.breathe > 0.05;

    // Re-project the rain sheet so it always spans the camera frustum and
    // stays between the camera and the triangle (never a background patch).
    const cam = this.camera;
    const fwd = _rainDir.subVectors(this.camLook, cam.position).normalize();
    const vHalf = Math.tan((cam.fov * Math.PI) / 360);
    // keep every drop in front of the diorama (its front steps reach z ≈ 4)
    const maxDepth = Math.max(4, cam.position.z - 5.5);
    const pos = this.rain.geometry.attributes.position;
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d[1] -= dt * 0.5; // normalized fall speed
      if (d[1] < -1) d[1] += 2;
      const depth = Math.min(11 + d[2] * 9, maxDepth); // 11..20 ahead, clamped
      const halfH = vHalf * depth * 1.25;
      const halfW = halfH * cam.aspect * 1.1;
      const x = cam.position.x + fwd.x * depth + d[0] * halfW;
      const y = cam.position.y + fwd.y * depth + d[1] * halfH;
      const z = cam.position.z + fwd.z * depth;
      const len = 0.45 * (depth / 12);
      pos.setXYZ(i * 2, x, y, z);
      pos.setXYZ(i * 2 + 1, x - len * 0.08, y + len, z);
    }
    pos.needsUpdate = true;
  }
}
