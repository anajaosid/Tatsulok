// Elias: movement, climbing, collision, stamina and the flashlight.

import * as THREE from 'three';
import { Character } from '../characters/CharacterModel.js';
import { look } from '../data/characters.js';
import { clamp, damp } from '../core/util.js';

const HALF_W = 0.26;
const HALF_D = 0.22;
const WALK = 3.4;
const RUN = 5.8;
const SNEAK = 1.7;
const GRAVITY = 21;
const JUMP = 7.4;

export class Player {
  constructor(game, scene) {
    this.game = game;
    this.character = new Character(look('elias'));
    this.character.onStep = () => this.footstep();
    scene.add(this.character.group);
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.lane = 0;
    this.grounded = true;
    this.rail = null;
    this.facing = 1;
    this.crouching = false;
    this.hidden = false;
    this.control = true;
    this.noise = 0;
    this.maxY = 0;
    this.landT = 0;
    this.autoTarget = null;
    this.carry = null;
    this.invulnerable = 0;
    this.doorT = 0;
    this.surface = 'concrete';

    this.flashlight = new THREE.SpotLight(0xfff2d6, 0, 18, 0.46, 0.45, 1.2);
    this.flashTarget = new THREE.Object3D();
    this.flashlight.target = this.flashTarget;
    scene.add(this.flashlight, this.flashTarget);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 8), new THREE.MeshLambertMaterial({ color: '#3a3f45' }));
    bulb.position.set(0, -0.28, 0.08);
    bulb.rotation.x = Math.PI / 2;
    bulb.visible = false;
    this.character.bones.elR.add(bulb);
    this.torch = bulb;
    this.flashOn = false;
  }

  place(x, y, z = 0) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.lane = z < -2.5 ? z : 0;
    this.grounded = true;
    this.rail = null;
    this.maxY = y;
    this.hidden = false;
    this.autoTarget = null;
    this.syncModel(0, true);
  }

  get stats() {
    return this.game.state.stats;
  }

  /** 0..1 - how heavily social gravity drags on movement. */
  get weight() {
    return this.game.social ? this.game.social.weight() : 0;
  }

  enterDoor(x, z) {
    this.pos.x = x;
    this.lane = z;
    this.doorT = 0.6;
  }

  footstep() {
    if (!this.grounded && !this.rail) return;
    const audio = this.game.audio;
    let surface = this.surface;
    if (this.rail) surface = this.rail.rail.type === 'ladder' ? 'metal' : this.rail.rail.surface || 'stair';
    const volume = this.crouching ? 0.12 : this.character.pose === 'run' ? 0.5 : 0.3;
    audio.step?.(surface, volume);
    if (this.rail && Math.random() < 0.06) audio.play('stair_creak', { volume: 0.35 });
  }

  /** Walks automatically to x (used by cinematics and tests). */
  walkTo(x, speed = WALK) {
    return new Promise((resolve) => {
      this.autoTarget = { x, speed, resolve, t: 0 };
    });
  }

  toggleFlashlight(force) {
    const has = this.game.inventory?.has('flashlight');
    if (!has) return this.game.toast('Wala ka pang flashlight.');
    const on = force ?? !this.flashOn;
    if (on && this.stats.battery <= 0) return this.game.toast('Ubos na ang baterya.');
    this.flashOn = on;
    this.game.audio.play('flash_click', { volume: 0.6 });
  }

  boxAt(x, y, z) {
    const h = this.crouching ? 1.15 : 1.7;
    return { x0: x - HALF_W, x1: x + HALF_W, y0: y, y1: y + h, z0: z - HALF_D, z1: z + HALF_D };
  }

  overlaps(a, s) {
    return a.x1 > s.x0 && a.x0 < s.x1 && a.y1 > s.y0 && a.y0 < s.y1 && a.z1 > s.z0 && a.z0 < s.z1;
  }

  collide(dx, dy, dz) {
    const solids = this.solidsNear;
    const p = this.pos;
    // x axis with step-up
    if (dx) {
      p.x += dx;
      let box = this.boxAt(p.x, p.y, p.z);
      for (const s of solids) {
        if (!this.overlaps(box, s)) continue;
        const step = s.y1 - p.y;
        if (this.grounded && step > 0 && step <= 0.42 && !solids.some((o) => o !== s && this.overlaps(this.boxAt(p.x, s.y1 + 0.001, p.z), o))) {
          p.y = s.y1;
        } else {
          p.x = dx > 0 ? s.x0 - HALF_W - 0.001 : s.x1 + HALF_W + 0.001;
          this.vel.x = 0;
        }
        box = this.boxAt(p.x, p.y, p.z);
      }
    }
    if (dz) {
      p.z += dz;
      const box = this.boxAt(p.x, p.y, p.z);
      for (const s of solids) {
        if (!this.overlaps(box, s) || s.y1 - p.y <= 0.05) continue;
        p.z -= dz;
        this.vel.z = 0;
        break;
      }
    }
    p.y += dy;
    let landed = false;
    const box = this.boxAt(p.x, p.y, p.z);
    for (const s of solids) {
      if (!this.overlaps(box, s)) continue;
      if (dy <= 0 && p.y - dy >= s.y1 - 0.45) {
        p.y = s.y1;
        landed = true;
      } else if (dy > 0) {
        p.y = s.y0 - (box.y1 - box.y0) - 0.001;
        this.vel.y = 0;
      }
      box.y0 = p.y;
      box.y1 = p.y + (this.crouching ? 1.15 : 1.7);
    }
    return landed;
  }

  canStand() {
    const box = { x0: this.pos.x - HALF_W, x1: this.pos.x + HALF_W, y0: this.pos.y + 0.05, y1: this.pos.y + 1.7, z0: this.pos.z - HALF_D, z1: this.pos.z + HALF_D };
    return !this.solidsNear.some((s) => this.overlaps(box, s));
  }

  /* ---------------------------- rails --------------------------- */

  tryStartRail(up) {
    const world = this.game.world;
    const node = world.nodeNear(this.pos.x, this.pos.y, 0.75);
    if (!node) {
      // Standing on a locked staircase (e.g. Paanan ng Hagdan without the
      // clearance)? Say why instead of ignoring the W press.
      if (Math.abs(this.pos.z) <= 0.9) {
        const blocked = world.blockedRailNear(this.pos.x, this.pos.y, 0.75);
        if (blocked) this.railLockedHint(blocked);
      }
      return false;
    }
    // Must stand in the node's own depth lane: street nodes are at z 0 (the
    // old absolute check), landings sit deeper (s1 at z −2.4).
    if (Math.abs(this.pos.z - node.z) > 0.9) return false;
    let options = world.railsAt(node.id).filter((o) => (up ? o.up : o.down));
    if (!options.length) {
      const locked = world.rails.find((r) => (r.a === node.id || r.b === node.id) && !world.railUsable(r));
      if (locked) this.railLockedHint(locked);
      return false;
    }
    const input = this.game.input;
    const h = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    if (h) options = options.filter((o) => o.dx === h).concat(options.filter((o) => o.dx !== h));
    else options = [...options].sort((a, b) => (a.rail.priority || 0) - (b.rail.priority || 0));
    this.startRail(options[0].rail, node.id);
    return true;
  }

  /** Why W didn't start a climb — explain instead of failing silently. */
  railLockedHint(rail) {
    const g = this.game;
    if (rail.flag === 'cleared') {
      if (g.inventory.has('clearance')) {
        g.toast('May clearance ka na — ipakita kay Guwardiya Dodong (E).', { kind: 'info', duration: 5 });
      } else {
        if (!g.quests.started('m2')) g.quests.start('m2');
        g.toast('Walang pahintulot — puntahan si Kapitana Luz sa Barangay Hall.', { kind: 'info', duration: 5 });
      }
    } else if (rail.flag === 'm3Aligned' || rail.module) {
      if (g.state.flags.m3Aligned) g.toast('Umaandar pa ang hagdan — sandali lang.', { kind: 'info', duration: 4 });
      else g.toast('Hindi nakaayos ang gitnang hagdan — hanapin ang pingga sa landing.', { kind: 'info', duration: 5 });
    }
  }

  startRail(rail, fromId) {
    const world = this.game.world;
    const a = world.nodes.get(rail.a);
    const b = world.nodes.get(rail.b);
    const pts = [[a.x, a.y, a.z], ...(rail.via || []), [b.x, b.y, b.z]];
    const lengths = [0];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0, z0] = pts[i - 1];
      const [x1, y1, z1] = pts[i];
      lengths.push(lengths[i - 1] + Math.hypot(x1 - x0, y1 - y0, z1 - z0));
    }
    const len = lengths[lengths.length - 1];
    const fromA = fromId === rail.a;
    this.rail = { rail, pts, lengths, len, t: fromA ? 0.001 : len - 0.001, dir: fromA ? 1 : -1, a, b };
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.crouching = false;
    this.lane = 0;
    if (rail.type === 'elevator') this.game.audio.play('gears', { volume: 0.7 });
    if (rail.onStart) rail.onStart(this.game, fromA);
  }

  updateRail(dt, input) {
    const r = this.rail;
    const { rail, a, b } = r;
    const climbUp = b.y >= a.y ? 1 : -1;
    let v = 0;
    if (rail.type === 'elevator') v = r.dir;
    else if (this.control) {
      const up = input.held('up');
      const down = input.held('down');
      const h = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
      if (up) v = climbUp;
      else if (down) v = -climbUp;
      else if (h && Math.abs(b.x - a.x) > 0.5) v = h * Math.sign(b.x - a.x);
    }
    if (this.autoRail) v = this.autoRail;
    if (v) r.dir = v;
    const goingUp = v === climbUp;
    const weight = this.weight;
    let speed = rail.type === 'ladder' ? 2.2 : rail.type === 'elevator' ? rail.speed || 4 : 3.1;
    const sprint = this.control && input.held('run') && this.stats.stamina > 5 && rail.type !== 'elevator';
    if (sprint) speed *= 1.45;
    if (goingUp && rail.type !== 'elevator') {
      speed *= 1 - weight * 0.38;
      if (this.stats.stamina < 8) speed *= 0.6;
      const drain = (rail.type === 'ladder' ? 5 : 3.2) * (1 + weight * 1.6) * (sprint ? 2.4 : 1);
      if (v) this.stats.stamina = Math.max(0, this.stats.stamina - drain * dt);
    }
    r.t = clamp(r.t + v * speed * dt, 0, r.len);
    let i = 1;
    while (i < r.lengths.length - 1 && r.lengths[i] < r.t) i++;
    const k = (r.t - r.lengths[i - 1]) / Math.max(1e-6, r.lengths[i] - r.lengths[i - 1]);
    const p0 = r.pts[i - 1];
    const p1 = r.pts[i];
    this.pos.set(p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k);
    const sx = (p1[0] - p0[0]) * r.dir;
    if (Math.abs(sx) > 0.05) this.facing = Math.sign(sx);
    const vertical = Math.abs(p1[1] - p0[1]) > 0.05;
    const ch = this.character;
    ch.strain = goingUp ? weight + (this.stats.stamina < 25 ? 0.4 : 0) : 0;
    ch.speed = v ? speed : 0;
    ch.setPose(rail.type === 'elevator' ? 'idle' : rail.type === 'ladder' && vertical ? 'climb' : !v ? 'idle' : vertical ? 'stairs' : 'walk');
    if (rail.car) rail.car.position.y = this.pos.y;
    this.noise = v ? (sprint ? 0.9 : 0.4) : 0;
    if (rail.type === 'ladder' && this.control && input.pressed('jump')) {
      this.rail = null;
      this.grounded = false;
      this.maxY = this.pos.y;
      this.pos.z = 0;
      return;
    }
    if ((r.t <= 0 && r.dir < 0) || (r.t >= r.len && r.dir > 0)) {
      const node = r.dir > 0 ? b : a;
      this.pos.set(node.x, node.y, node.z);
      this.lane = node.z; // stay in the node's depth lane (landings sit at z −2.4)
      this.rail = null;
      this.grounded = true;
      this.maxY = node.y;
      this.autoRail = 0;
      rail.onEnd?.(this.game, node.id);
      // carry on to the next flight while the key is still held
      if (this.control && (input.held('up') || input.held('down')) && rail.type !== 'elevator') {
        const wantUp = input.held('up');
        const next = this.game.world.railsAt(node.id).filter((o) => o.rail !== rail && (wantUp ? o.up : o.down));
        if (next.length === 1) this.startRail(next[0].rail, node.id);
      }
    }
  }

  /* ---------------------------- update -------------------------- */

  update(dt, input) {
    const stats = this.stats;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.doorT = Math.max(0, this.doorT - dt);
    this.landT = Math.max(0, this.landT - dt);
    const world = this.game.world;
    this.solidsNear = [];
    const px = this.pos.x;
    const py = this.pos.y;
    for (const s of world.solids()) if (s.x1 > px - 4 && s.x0 < px + 4 && s.y1 > py - 8 && s.y0 < py + 6) this.solidsNear.push(s);

    if (this.rail) {
      this.updateRail(dt, input);
      this.syncModel(dt);
      this.updateFlashlight(dt);
      return;
    }

    const control = this.control && !this.hidden;
    let h = control ? (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0) : 0;
    let target = 0;
    const running = control && input.held('run') && stats.stamina > 3 && !this.carry;
    const wantCrouch = control && input.held('crouch');
    if (wantCrouch) this.crouching = true;
    else if (this.crouching && this.canStand()) this.crouching = false;
    let speed = this.crouching ? SNEAK : running ? RUN : WALK;
    speed *= 1 - this.weight * 0.22;
    if (this.carry) speed *= 0.72;
    if (stats.health < 30) speed *= 0.85;
    target = h * speed;
    if (this.autoTarget) {
      const a = this.autoTarget;
      a.t += dt;
      const d = a.x - this.pos.x;
      if (Math.abs(d) < 0.12 || a.t > 12) {
        this.autoTarget = null;
        a.resolve();
        target = 0;
      } else {
        target = Math.sign(d) * a.speed;
        h = Math.sign(d);
      }
    }
    this.vel.x = damp(this.vel.x, target, this.grounded ? 13 : 4, dt);
    if (Math.abs(this.vel.x) < 0.02) this.vel.x = 0;
    if (h) this.facing = h;

    if (running && h && this.grounded) stats.stamina = Math.max(0, stats.stamina - dt * (9 + this.weight * 8));
    else if (this.grounded) stats.stamina = Math.min(100, stats.stamina + dt * (h ? 7 : 14));

    // vertical: ladders and stairs take priority over depth movement
    const zone = world.depthZoneAt(this.pos.x, this.pos.y);
    const inDepth = zone && this.lane === 0;
    let vz = 0;
    if (control && this.grounded) {
      const upPressed = input.pressed('up') || (input.held('up') && !inDepth);
      const downPressed = input.pressed('down') || (input.held('down') && !inDepth);
      if (upPressed && this.tryStartRail(true)) return this.syncModel(dt);
      if (downPressed && this.tryStartRail(false)) return this.syncModel(dt);
      if (input.pressed('jump') && !this.crouching && !this.carry) {
        this.vel.y = JUMP * (1 - this.weight * 0.2);
        this.grounded = false;
        this.maxY = this.pos.y;
        stats.stamina = Math.max(0, stats.stamina - 4);
        this.game.audio.play('jump', { volume: 0.35 });
      }
      if (inDepth) vz = ((input.held('down') ? 1 : 0) - (input.held('up') ? 1 : 0)) * speed * 0.75;
    }
    let dz;
    if (inDepth) {
      dz = vz * dt;
      const nz = clamp(this.pos.z + dz, zone.zMin, zone.zMax);
      dz = nz - this.pos.z;
    } else {
      const goal = this.lane;
      dz = damp(this.pos.z, goal, this.doorT > 0 ? 7 : 5, dt) - this.pos.z;
    }

    this.vel.y -= GRAVITY * dt;
    this.vel.y = Math.max(this.vel.y, -24);
    const wasGrounded = this.grounded;
    let dy = this.vel.y * dt;
    if (wasGrounded && this.vel.y < 0) dy = Math.min(dy, -0.06);
    const moveX = this.vel.x * dt;
    let landed = false;
    if (this.doorT > 0) {
      // passing through a doorway ignores walls
      this.pos.z += dz;
      this.pos.x += moveX;
      landed = this.collide(0, dy, 0);
    } else {
      landed = this.collide(moveX, dy, dz);
    }
    if (landed) {
      if (!wasGrounded) this.land();
      this.grounded = true;
      this.vel.y = 0;
      this.maxY = this.pos.y;
    } else {
      this.grounded = false;
      this.maxY = Math.max(this.maxY, this.pos.y);
      if (this.pos.y < this.maxY - 24 || this.pos.y < -16) this.game.die('fall');
    }

    const moving = Math.abs(this.vel.x) > 0.25 || Math.abs(vz) > 0.25;
    const ch = this.character;
    let pose = 'idle';
    if (!this.grounded && (this.vel.y > 0.5 || this.maxY - this.pos.y > 0.2)) pose = this.maxY - this.pos.y > 2.5 ? 'fall' : 'jump';
    else if (this.crouching) pose = 'crouch';
    else if (moving) pose = running && Math.abs(this.vel.x) > 3.9 ? 'run' : 'walk';
    else if (this.landT > 0) pose = 'land';
    ch.speed = moving ? Math.max(Math.abs(this.vel.x), Math.abs(vz)) : 0;
    ch.strain = 0;
    ch.setPose(pose);
    this.noise = !moving ? 0 : pose === 'run' ? 1 : this.crouching ? 0.1 : 0.45;
    if (Math.abs(vz) > 0.3 && Math.abs(this.vel.x) < 0.3) ch.facing = vz > 0 ? 'front' : 'back';
    else ch.facing = this.facing;
    this.syncModel(dt);
    this.updateFlashlight(dt);
  }

  land() {
    const fall = this.maxY - this.pos.y;
    if (fall > 0.6) {
      this.landT = 0.18;
      this.game.audio.play('land', { volume: clamp(fall / 5, 0.25, 0.9) });
      this.game.emitNoise?.(this.pos.x, this.pos.y, 0.9);
    }
    if (fall > 4.6) {
      this.game.camera.shake(clamp(fall / 18, 0.1, 0.6));
      this.game.damage((fall - 4.6) * 11, 'fall');
    }
  }

  updateFlashlight(dt) {
    if (this.flashOn) {
      this.stats.battery = Math.max(0, this.stats.battery - dt * 0.55);
      if (this.stats.battery <= 0) {
        this.flashOn = false;
        this.game.toast('Namatay ang flashlight. Ubos ang baterya.');
      }
    }
    this.torch.visible = this.flashOn;
    const flicker = this.stats.battery < 12 ? (Math.random() < 0.08 ? 0.2 : 1) : 1;
    this.flashlight.intensity = this.flashOn ? 38 * flicker : 0;
    const dir = this.facing;
    this.flashlight.position.set(this.pos.x + dir * 0.25, this.pos.y + 1.15, this.pos.z + 0.3);
    this.flashTarget.position.set(this.pos.x + dir * 6, this.pos.y + 0.7, this.pos.z - 1.2);
  }

  syncModel(dt, snap = false) {
    const ch = this.character;
    ch.group.position.copy(this.pos);
    ch.group.visible = !this.hidden;
    if (this.flashOn && ch.pose === 'idle') ch.overlay = 'flashlight';
    else if (this.carry) ch.overlay = 'hold';
    else ch.overlay = null;
    if (this.rail) ch.facing = this.facing;
    ch.shadow.visible = this.grounded || !!this.rail;
    ch.update(snap ? 0.016 : dt, { snap });
  }
}
