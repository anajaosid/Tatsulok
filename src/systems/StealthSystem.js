// Hiding, throwing cans to distract, and being seen.

export class StealthSystem {
  constructor(game) {
    this.game = game;
    this.hidden = null; // {x, z}
    this.alert = 0;
    this.seenBy = new Set();
    this.noiseSpots = [];
    this.throwCool = 0;
    this.caughtT = 0;
  }

  get state() {
    return this.game.state;
  }

  reset() {
    this.hidden = null;
    this.alert = 0;
    this.seenBy.clear();
    this.noiseSpots = [];
    this.throwCool = 0;
    this.caughtT = 0;
  }

  alerted() {
    return this.alert > 0.05 || this.seenBy.size > 0;
  }

  toggleHide(x, z) {
    const game = this.game;
    if (this.hidden) {
      // Come back out exactly where you stood — never leave the player
      // wedged deep in the furniture with no way to reach the door.
      const back = this.hidden;
      this.hidden = null;
      game.player.hidden = false;
      game.player.pos.x = back.px;
      game.player.pos.z = back.pz;
      game.player.lane = back.pz;
      game.player.vel.set(0, 0, 0);
      game.audio.play('door_close', { volume: 0.35 });
      game.ui.prompt(null);
      game.ui.cooldown = 0.3;
      return;
    }
    const hx = x ?? game.player.pos.x;
    const hz = z ?? game.player.pos.z;
    this.hidden = { x: hx, z: hz, px: game.player.pos.x, pz: game.player.pos.z };
    game.player.hidden = true;
    game.player.pos.x = hx;
    game.player.pos.z = hz;
    game.player.lane = hz;
    game.player.vel.set(0, 0, 0);
    game.audio.play('door_open', { volume: 0.35 });
    game.toast('Nagtago ka. Hindi ka nila makikita kung hindi ka gagagalaw.', { kind: 'info', duration: 3 });
  }

  throwCan() {
    const game = this.game;
    if (this.throwCool > 0 || game.player.hidden) return;
    if (!game.inventory.has('lata')) {
      game.toast('Walang lata sa bulsa mo. Hanapin sa mga basurahan.', { kind: 'info' });
      return;
    }
    game.inventory.remove('lata');
    this.throwCool = 1.6;
    const p = game.player.pos;
    const dir = game.player.facing;
    const tx = p.x + dir * 5.5;
    game.audio.playAt('can_bounce', tx, p.y, { volume: 0.9, range: 14 });
    game.audio.playAt('impact_metal', tx, p.y, { volume: 0.5, range: 10, delay: 0.35 });
    game.camera.shake(0.05);
    this.noiseSpots.push({ x: tx, y: p.y, t: 2.5, loud: 1 });
    game.toast('Bumagsak ang lata...', { kind: 'info' });
  }

  noise(x, y, loud) {
    this.noiseSpots.push({ x, y, t: 2.5, loud });
  }

  update(dt) {
    const game = this.game;
    const s = this.state;
    this.throwCool = Math.max(0, this.throwCool - dt);
    for (const n of this.noiseSpots) n.t -= dt;
    this.noiseSpots = this.noiseSpots.filter((n) => n.t > 0);

    // guards and watchers
    const level = game.sceneManager.current;
    const p = game.player.pos;
    let spotted = false;
    if (!game.busy() && level?.dangerous !== false && !level?.safe) {
      // Dodong: his red zone lives MID-STAIR only. The street below is open —
      // walk by (and talk to him) freely from the start; climb without the
      // clearance and he turns you back at the middle of the staircase.
      const dodong = game.npcs.list.find((n) => n.def.id === 'dodong' && n.visible);
      const hasPass = s.flags.cleared || game.inventory.has('clearance');
      if (dodong && !hasPass && !this.hidden &&
          p.x >= 32.5 && p.x <= 47 && p.y >= 2 && p.y <= 31) {
        spotted = true;
        if (!this.seenBy.has(dodong.id)) {
          this.seenBy.add(dodong.id);
          dodong.say('Hoy! Walang pahintulot — bumaba ka muna!');
          game.audio.play('screech', { volume: 0.6 });
          game.social.standing(-2, 'Nahuli kang umaakyat nang walang papel');
        }
      }
      for (const npc of game.npcs.list) {
        if (!npc.visible || npc.engaged) continue;
        if (!['dodong', 'guardg', 'opisyal', 'aurelio'].includes(npc.def.id)) continue;
        // Dodong is handled by the stair zone above; the office guard stands
        // down once you actually work there; Don Aurelio is no one's capture.
        if (npc.def.id === 'dodong') continue;
        if (npc.def.id === 'guardg' && game.state.flags.hired) continue;
        const dx = p.x - npc.x;
        const dy = p.y - npc.y;
        if (Math.abs(dy) > 2) continue;
        const facingRight = npc.character.facing === 1 || npc.character.facing === 'front';
        const facingLeft = npc.character.facing === -1;
        const inFront = (facingRight && dx > 0) || (facingLeft && dx < 0) || npc.character.facing === 'front';
        const dist = Math.hypot(dx, dy * 2);
        const crouchBonus = game.player.crouching ? 0.55 : 1;
        if (!this.hidden && inFront && dist < 6.5 * crouchBonus && Math.abs(p.z - npc.z) < 3) {
          spotted = true;
          if (!this.seenBy.has(npc.id)) {
            this.seenBy.add(npc.id);
            npc.say('Hoy! Anong ginagawa mo dito?');
            game.audio.play('screech', { volume: 0.6 });
            game.social.standing(-2, 'Nahuli kang gumagala sa bawal');
          }
          break;
        }
        // investigate thrown cans
        for (const n of this.noiseSpots) {
          if (Math.abs(n.x - npc.x) < 7 && Math.abs(n.y - npc.y) < 3 && npc.character.facing === 'front') {
            npc.walkTo(n.x + (npc.x > n.x ? 1.2 : -1.2), 1.4);
            break;
          }
        }
      }
    }

    if (this.hidden) {
      this.alert = Math.max(0, this.alert - dt * 0.5);
      game.ui.setDetection(0);
      return;
    }
    if (spotted) {
      this.caughtT += dt;
      this.alert = Math.min(1, this.alert + dt * 1.4);
      game.ui.setDetection(this.alert);
      game.effects.danger = Math.max(game.effects.danger, this.alert * 0.35);
      if (this.alert >= 1 && this.caughtT > 1.4) this.caught();
      return;
    }
    this.seenBy.clear();
    this.caughtT = 0;
    this.alert = Math.max(0, this.alert - dt * 0.6);
    game.ui.setDetection(this.alert);
    if (this.alert < 0.05) game.effects.danger = 0;
  }

  caught() {
    const game = this.game;
    this.reset();
    game.state.stats.health = Math.max(20, game.state.stats.health - 15);
    game.social.standing(-8, 'Nahuli ka sa bawal na lugar');
    game.redFlash(0.6);
    game.audio.play('hurt', { volume: 0.8 });
    game.toast('Hinuli ka. Ibinagsak ka sa baba ng hagdan.', { kind: 'bad', duration: 5 });
    if (!game.state.flags.cleared && !game.inventory.has('clearance') && !game.quests.started('m2')) {
      game.quests.start('m2');
      game.toast('Kailangan ng pahintulot — puntahan si Kapitana Luz sa Barangay Hall.', { kind: 'info', duration: 6 });
    }
    game.player.place(30.4, 0, -0.5);
    game.camera.snap(game.player.pos, 1);
    game.story.balikSaIbaba?.();
  }
}
