// The fall: a dark shaft, a triangle of light far below, drifting dust.

import * as THREE from 'three';

export class DeathSequence {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050406');
    this.scene.fog = new THREE.Fog('#050406', 4, 30);
    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 80);
    this.camera.position.set(0, 2, 10);
    this.time = 0;

    const tri = new THREE.Shape();
    tri.moveTo(-2.4, -1.6);
    tri.lineTo(2.4, -1.6);
    tri.lineTo(0, 2.6);
    tri.closePath();
    const glow = new THREE.Mesh(
      new THREE.ShapeGeometry(tri),
      new THREE.MeshBasicMaterial({ color: '#7a1020', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    glow.position.set(0, -3, -16);
    this.scene.add(glow);
    this.glow = glow;

    const core = new THREE.Mesh(
      new THREE.ShapeGeometry(tri),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    core.scale.setScalar(0.55);
    core.position.set(0, -3, -15.9);
    this.scene.add(core);

    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#6a5a52', size: 0.07, transparent: true, opacity: 0.7 }));
    this.scene.add(this.dust);

    this.grade = {
      saturation: 0.3,
      contrast: 1.15,
      exposure: 0.85,
      vignette: 1,
      tint: new THREE.Color('#f0e2e2'),
      lift: new THREE.Color('#020103'),
    };
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    this.camera.position.z = 10 - Math.min(6, t * 0.5);
    this.camera.position.y = 2 - Math.min(3, t * 0.35);
    this.camera.lookAt(0, -2.5, -16);
    this.glow.material.opacity = 0.7 + Math.sin(t * 1.4) * 0.2;
    this.glow.scale.setScalar(1 + Math.sin(t * 0.7) * 0.05);
    const pos = this.dust.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * (0.4 + (i % 5) * 0.12);
      if (y < -9) y += 18;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    this.dust.rotation.z = Math.sin(t * 0.2) * 0.05;
  }
}
