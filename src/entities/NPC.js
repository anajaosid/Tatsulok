// People of the triangle: simple routines, awareness of the player, short barks.

import { Character } from '../characters/CharacterModel.js';
import { look } from '../data/characters.js';
import { pick, damp } from '../core/util.js';

export class NPC {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.id = def.id;
    this.character = new Character(look(def.look || def.id));
    this.name = def.name || this.character.look.name;
    game.scene.add(this.character.group);
    this.x = def.x;
    this.y = def.y ?? 0;
    this.z = def.z ?? -1;
    this.visible = true;
    this.talking = false;
    this.engaged = false;
    this.wait = Math.random() * 3;
    this.dir = 1;
    this.barkCooldown = 4 + Math.random() * 8;
    this.path = null;
    this.reset();
  }

  reset() {
    const d = this.def;
    this.x = d.x;
    this.y = d.y ?? 0;
    this.z = d.z ?? -1;
    this.path = null;
    this.engaged = false;
    this.talking = false;
    this.character.facing = d.facing ?? 'front';
  }

  get level() {
    return this.def.level;
  }

  startTalk(player) {
    this.engaged = true;
    this.facePlayer(player);
  }

  endTalk() {
    this.engaged = false;
    this.talking = false;
  }

  setTalking(on) {
    this.talking = on;
  }

  facePlayer(player) {
    const dx = player.pos.x - this.x;
    this.character.facing = Math.abs(dx) < 0.35 ? 'front' : Math.sign(dx);
  }

  /** Scripted walk; resolves on arrival. */
  walkTo(x, speed = 1.6) {
    return new Promise((resolve) => {
      this.path = { x, speed, resolve };
    });
  }

  place(x, y, z) {
    this.x = x;
    if (y !== undefined) this.y = y;
    if (z !== undefined) this.z = z;
  }

  isPresent() {
    if (!this.game.world.active.has(this.level)) return false;
    return this.def.when ? !!this.def.when(this.game) : true;
  }

  update(dt) {
    const present = this.isPresent();
    this.visible = present;
    this.character.group.visible = present;
    if (!present) return;
    const player = this.game.player;
    const b = this.def.behaviour || {};
    const ch = this.character;
    let speed = 0;
    let pose = this.def.pose || 'idle';
    const near = Math.abs(player.pos.x - this.x) < 2.6 && Math.abs(player.pos.y - this.y) < 1.5;

    if (this.path) {
      const d = this.path.x - this.x;
      if (Math.abs(d) < 0.08) {
        const done = this.path.resolve;
        this.path = null;
        done();
      } else {
        const step = Math.sign(d) * Math.min(Math.abs(d), this.path.speed * dt);
        this.x += step;
        ch.facing = Math.sign(d);
        speed = this.path.speed;
        pose = speed > 3 ? 'run' : 'walk';
      }
    } else if (this.engaged) {
      this.facePlayer(player);
      pose = this.talking ? (this.def.pose === 'sit' || this.def.pose === 'sitType' ? 'sit' : 'talk') : this.def.pose === 'sit' || this.def.pose === 'sitType' ? 'sit' : 'idle';
    } else if (b.type === 'wander' && !(near && b.stopNear !== false)) {
      if (this.wait > 0) {
        this.wait -= dt;
      } else {
        const goal = this.dir > 0 ? b.x1 : b.x0;
        const d = goal - this.x;
        if (Math.abs(d) < 0.15) {
          this.dir = -this.dir;
          this.wait = 1.5 + Math.random() * 4;
        } else {
          this.x += Math.sign(d) * (b.speed || 1.1) * dt;
          speed = b.speed || 1.1;
          ch.facing = Math.sign(d);
          pose = speed > 3 ? 'run' : 'walk';
        }
      }
    } else if (b.type === 'follow') {
      const d = player.pos.x - this.x;
      if (Math.abs(d) > 1.4) {
        this.x += Math.sign(d) * Math.min(Math.abs(d) - 1.4, (b.speed || 3) * dt);
        speed = b.speed || 3;
        ch.facing = Math.sign(d);
        pose = 'walk';
      }
      this.y = damp(this.y, player.pos.y, 8, dt);
      this.z = damp(this.z, player.pos.z - 0.6, 6, dt);
    } else if (near && !['sweep', 'work', 'wash', 'sitType'].includes(pose)) {
      this.facePlayer(player);
    } else if (this.def.facing !== undefined) {
      ch.facing = this.def.facing;
    }

    ch.speed = speed;
    ch.talking = this.talking;
    ch.setPose(pose);
    ch.group.position.set(this.x, this.y + (this.def.lift || 0), this.z);
    // animate only when reasonably close; distant people can skip updates
    const dist = Math.abs(player.pos.x - this.x) + Math.abs(player.pos.y - this.y) * 2;
    if (dist < 34) ch.update(dt);

    this.barkCooldown -= dt;
    if (near && this.barkCooldown <= 0 && !this.engaged && this.def.bark && !this.game.busy()) {
      this.barkCooldown = 14 + Math.random() * 16;
      const lines = typeof this.def.bark === 'function' ? this.def.bark(this.game) : this.def.bark;
      if (lines?.length) {
        const echo = this.game.hunger.tier() >= 2 && Math.random() < 0.4 ? this.game.hunger.echoPhrase() : null;
        this.say(echo || pick(lines));
      }
    }
  }

  /** Floating speech bubble. */
  say(text, seconds = 3.6) {
    this.game.ui.bubble(`npc:${this.id}`, () => ({ x: this.x, y: this.y + this.character.height + 0.35, z: this.z }), text, seconds);
  }

  dispose() {
    this.character.dispose();
  }
}

export class NPCManager {
  constructor(game, defs) {
    this.game = game;
    this.list = defs.map((d) => new NPC(game, d));
    this.byId = new Map();
    for (const n of this.list) if (!this.byId.has(n.id)) this.byId.set(n.id, n);
  }

  get(id) {
    return this.byId.get(id) || null;
  }

  reset() {
    for (const n of this.list) n.reset();
  }

  update(dt) {
    for (const n of this.list) n.update(dt);
  }

  /** Nearest visible NPC the player can talk to. */
  nearest(player) {
    let best = null;
    let bd = Infinity;
    for (const n of this.list) {
      if (!n.visible || !n.def.talk || n.engaged) continue;
      const lane = n.def.talkZ ?? (n.z > -2.5 ? 0 : n.z);
      if (Math.abs(player.pos.y - n.y) > 1.3) continue;
      if (Math.abs(player.pos.z - lane) > (n.def.zr ?? 1.7)) continue;
      const d = Math.abs(player.pos.x - n.x);
      if (d < (n.def.reach ?? 1.25) && d < bd) {
        bd = d;
        best = n;
      }
    }
    return best ? { npc: best, dist: bd } : null;
  }

  murmur(text) {
    const p = this.game.player.pos;
    const near = this.list.filter((n) => n.visible && Math.abs(n.x - p.x) < 10 && Math.abs(n.y - p.y) < 3);
    if (near.length) pick(near).say(text, 4);
  }
}
