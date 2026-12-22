// The 3D side-view camera: follows the player on X/Y with genuine depth,
// frames each area differently and supports cinematic moves.

import * as THREE from 'three';
import { clamp, damp, easeInOut } from './util.js';

const DEFAULT_FRAME = { dist: 13.6, height: 3.5, look: 2.45, fov: 34 };

export class CameraController {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 600);
    this.pos = new THREE.Vector3(0, 4, 15);
    this.look = new THREE.Vector3(0, 1.6, 0);
    this.frame = { ...DEFAULT_FRAME };
    this.goalFrame = { ...DEFAULT_FRAME };
    this.lookAhead = 0;
    this.bounds = null;
    this.cinematic = null;
    this.shakeAmp = 0;
    this.shakeEnabled = true;
    this.reducedMotion = false;
    this.time = 0;
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  setFrame(frame) {
    this.goalFrame = { ...DEFAULT_FRAME, ...frame };
  }

  shake(amount) {
    if (!this.shakeEnabled || this.reducedMotion) return;
    this.shakeAmp = Math.min(0.5, Math.max(this.shakeAmp, amount));
  }

  /** Jump to the follow position immediately (after teleports / loading). */
  snap(target, facing = 1) {
    this.frame = { ...this.goalFrame };
    this.lookAhead = facing * 1.2;
    const goal = this.followGoal(target);
    this.pos.copy(goal.pos);
    this.look.copy(goal.look);
    this.apply(0);
  }

  followGoal(target) {
    const f = this.frame;
    // wider screens need less distance to show the same height; narrow screens pull back
    const aspectComp = clamp(1.6 / Math.max(0.5, this.camera.aspect), 1, 1.45);
    let x = target.x + this.lookAhead;
    if (this.bounds) {
      const halfW = Math.tan((f.fov * Math.PI) / 360) * f.dist * aspectComp * this.camera.aspect;
      const min = this.bounds.x0 + halfW * 0.6;
      const max = this.bounds.x1 - halfW * 0.6;
      x = min < max ? clamp(x, min, max) : (this.bounds.x0 + this.bounds.x1) / 2;
    }
    const z = (target.z || 0) * 0.45;
    return {
      pos: new THREE.Vector3(x, target.y + f.height, z + f.dist * aspectComp),
      look: new THREE.Vector3(x, target.y + f.look, z),
    };
  }

  /** Cinematic move from the current view to (pos, look) over `seconds`. */
  moveTo(pos, look, seconds, ease = easeInOut) {
    this.cinematic = {
      fromPos: this.pos.clone(),
      fromLook: this.look.clone(),
      toPos: new THREE.Vector3(...pos),
      toLook: new THREE.Vector3(...look),
      t: 0,
      dur: Math.max(0.001, seconds),
      ease,
    };
  }

  /** Cut to a view, optionally drifting toward a second one. */
  cut(pos, look, driftPos, driftLook, seconds = 8) {
    this.pos.set(...pos);
    this.look.set(...look);
    this.moveTo(driftPos || pos, driftLook || look, seconds, (t) => t);
  }

  release() {
    this.cinematic = null;
  }

  update(dt, target, facing = 1, moving = false) {
    this.time += dt;
    if (this.cinematic) {
      const c = this.cinematic;
      c.t += dt;
      const k = c.ease(clamp(c.t / c.dur, 0, 1));
      this.pos.lerpVectors(c.fromPos, c.toPos, k);
      this.look.lerpVectors(c.fromLook, c.toLook, k);
    } else if (target) {
      const f = this.frame;
      const g = this.goalFrame;
      f.dist = damp(f.dist, g.dist, 1.8, dt);
      f.height = damp(f.height, g.height, 1.8, dt);
      f.look = damp(f.look, g.look, 1.8, dt);
      f.fov = damp(f.fov, g.fov, 1.8, dt);
      this.lookAhead = damp(this.lookAhead, facing * (moving ? 1.8 : 0.9), 1.4, dt);
      const goal = this.followGoal(target);
      const k = this.reducedMotion ? 3.2 : 4.5;
      this.pos.x = damp(this.pos.x, goal.pos.x, k, dt);
      this.pos.y = damp(this.pos.y, goal.pos.y, k * 1.2, dt);
      this.pos.z = damp(this.pos.z, goal.pos.z, k * 0.7, dt);
      this.look.x = damp(this.look.x, goal.look.x, k, dt);
      this.look.y = damp(this.look.y, goal.look.y, k * 1.2, dt);
      this.look.z = damp(this.look.z, goal.look.z, k, dt);
    }
    this.apply(dt);
  }

  apply(dt) {
    const cam = this.camera;
    cam.position.copy(this.pos);
    if (this.shakeAmp > 0.001) {
      const a = this.shakeAmp;
      cam.position.x += Math.sin(this.time * 41) * a * 0.6 + Math.sin(this.time * 67) * a * 0.3;
      cam.position.y += Math.sin(this.time * 53) * a * 0.5;
      this.shakeAmp = damp(this.shakeAmp, 0, 2.5, dt);
    }
    const fov = this.frame.fov;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(this.look.x + (cam.position.x - this.pos.x), this.look.y, this.look.z);
  }

  /** Project a world point to CSS pixel coordinates. */
  project(x, y, z, out = {}) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    out.x = ((v.x + 1) / 2) * window.innerWidth;
    out.y = ((1 - v.y) / 2) * window.innerHeight;
    out.visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    return out;
  }
}
