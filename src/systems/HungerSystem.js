// The hidden appetite of the triangle. It grows with division and betrayal and
// shrinks with solidarity and truth. It is never shown as a number: the world
// shows it instead.

import { clamp } from '../core/util.js';

const WRITINGS = [
  ['KUMAIN KA NA BA?', 'GUTOM', 'UMAKYAT'],
  ['ANG NASA ITAAS LANG', 'UMAKYAT PA', 'HINDI SILA TULAD MO'],
  ['SAYANG KUNG TUTULONG', 'IKAW LANG', 'PAKAININ MO KO'],
  ['BUSOG NA BUSOG', 'SALAMAT SA PAGKAIN', 'AKIN SILANG LAHAT'],
];

const PHRASES = ['Umakyat ka na lang.', 'Ganyan talaga ang buhay.', 'May kanya-kanyang lugar ang lahat.', 'Huwag mo na silang alalahanin.', 'Sipag lang, aangat ka rin.'];

export class HungerSystem {
  constructor(game) {
    this.game = game;
    this.timer = 40;
  }

  get value() {
    return this.game.state.hunger;
  }

  add(delta, why) {
    const s = this.game.state;
    s.hunger = clamp(s.hunger + delta, 0, 100);
    if (delta >= 8) {
      this.game.audio.play('groan_deep', { volume: 0.45, delay: 0.6 });
      this.game.camera.shake(0.08);
    }
    if (why) s.flags.hungerWhy = why;
  }

  tier() {
    const v = this.value;
    return v < 30 ? 0 : v < 55 ? 1 : v < 75 ? 2 : 3;
  }

  /** A phrase people start repeating when the triangle is well fed. */
  echoPhrase() {
    if (this.tier() < 2) return null;
    return PHRASES[Math.floor((this.game.state.playTime / 90) % PHRASES.length)];
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    const tier = this.tier();
    this.timer = 75 - tier * 14 + Math.random() * 30;
    if (tier === 0 || this.game.busy()) return;
    this.sign(tier);
  }

  sign(tier) {
    const game = this.game;
    const p = game.player.pos;
    const roll = Math.random();
    if (roll < 0.28) {
      const list = WRITINGS[tier];
      game.wallWriting(list[Math.floor(Math.random() * list.length)], p.x + (Math.random() < 0.5 ? -6 : 6), p.y + 2.2 + Math.random());
      game.audio.play('whisper', { volume: 0.25 + tier * 0.08 });
    } else if (roll < 0.5) {
      game.environment.shudder(0.8 + tier * 0.3);
      game.audio.play('groan', { volume: 0.3 + tier * 0.1 });
      if (tier >= 2) game.camera.shake(0.05 * tier);
    } else if (roll < 0.72 && tier >= 2) {
      game.radioMurmur();
    } else if (roll < 0.86) {
      game.npcs.murmur(this.echoPhrase() || 'Parang may narinig ka ba?');
    } else {
      game.audio.play('whisper', { volume: 0.35 });
      game.flashEffect('distortion', 0.35, 1.2);
    }
  }
}
