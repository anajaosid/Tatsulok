// Hunger, stamina drain on effort, death and resurrection.

export class SurvivalSystem {
  constructor(game) {
    this.game = game;
    this.accum = 0;
    this.deathT = 0;
    this.deathCause = 'fall';
    this.respawning = false;
  }

  get s() {
    return this.game.state;
  }

  reset() {
    this.accum = 0;
    this.deathT = 0;
    this.respawning = false;
  }

  update(dt) {
    if (this.game.dead) return this.updateDeath(dt);
    if (this.respawning) return;
    const s = this.s;
    this.accum += dt;
    if (this.accum < 1) return;
    this.accum = 0;
    const p = this.game.player;
    const moving = Math.abs(p.vel.x) > 0.4;
    // food and water
    s.hunger = Math.max(0, s.hunger - (moving ? 0.35 : 0.18));
    if (s.flags.nanaySick && !s.flags.medsGiven) s.stats.health = Math.max(1, s.stats.health - 0.4);
    if (s.stats.health < 18) s.stats.health = Math.max(1, s.stats.health - 0.25);
    // night
    if (s.flags.night && s.flags.woken && this.game.sceneManager.current?.level === 'under') {
      s.stats.health = Math.max(1, s.stats.health - 1.2);
      this.game.effects.desat = Math.min(0.5, this.game.effects.desat + 0.05);
    }
    // hunger consequences
    if (s.hunger <= 0 && Math.random() < 0.5) {
      s.stats.health = Math.max(1, s.stats.health - 2);
      this.game.hunger.add(2);
      if (Math.random() < 0.4) this.game.toast('Gutom na gutom ka. Hanapin ang pagkain.', { kind: 'warn' });
    } else if (s.hunger < 20 && Math.random() < 0.3) {
      this.game.effects.desat = Math.min(0.4, this.game.effects.desat + 0.03);
      if (Math.random() < 0.5) this.game.camera.shake(0.04);
    }
    this.game.effects.desat = Math.max(0, this.game.effects.desat - 0.04);
    if (s.stats.health <= 0 && !this.game.dead) this.game.die('hunger');
  }

  die(cause) {
    const game = this.game;
    if (this.respawning) return;
    this.deathCause = cause;
    this.deathT = 0;
    this.respawning = true;
    game.player.control = false;
    game.player.vel.set(0, 0, 0);
    game.ui.showHud(false);
    game.ui.prompt(null);
    game.audio.music(null, 1.5);
    game.audio.ambience({ heartbeat: 0.9, rain: 0 }, 2);
    game.audio.play('heartbeat', { volume: 0.8 });
    game.state.deaths += 1;
    game.state.log.push({ day: game.state.day, text: `Namatay: ${cause}`, kind: 'bad' });
    game.flashColor.set('#000000');
    game.flashEffect('flash', 0.85, 1.4);
  }

  updateDeath(dt) {
    const game = this.game;
    this.deathT += dt;
    game.effects.letterbox = Math.min(1, game.effects.letterbox + dt * 0.8);
    game.effects.desat = 0.7;
    if (this.deathT > 2.2 && !game.ui.dialogueOpen && !game.deathShown) {
      game.deathShown = true;
      this.showCause();
    }
  }

  async showCause() {
    const game = this.game;
    const s = this.s;
    const cause =
      this.deathCause === 'fall'
        ? 'Bumagsak ka. Ang bawat hakbang sa tatsulok ay may presyo.'
        : this.deathCause === 'hunger'
          ? 'Sumuko ang katawan mo. May iba pang nag-aantay sa iyo sa baba.'
          : this.deathCause === 'under'
            ? 'Hindi ka dapat nasa ilalim nang matagal. Doon nagsisimula ang gutom.'
            : 'Natapos ang araw mo nang mas maaga kaysa sa plano.';
    await game.ui.say(null, cause);
    const news = s.day > 1 ? game.social.endDay() : [];
    s.stats.health = 100;
    s.stats.stamina = 100;
    s.hunger = Math.max(35, s.hunger);
    const back = s.flags.evicted ? { x: -44, y: 0, z: -4 } : { x: -16.8, y: 0, z: -4 };
    game.player.place(back.x, back.y, back.z);
    game.camera.snap(game.player.pos, 1);
    game.state.log.push({ day: s.day, text: 'Nagising ka muli sa apartment.', kind: 'info' });
    game.ui.showHud(true);
    game.deathShown = false;
    this.respawning = false;
    game.dead = false;
    game.player.control = true;
    game.audio.ambience({ heartbeat: 0 }, 1);
    game.fadeTo(1, 0.4).then(() => {
      game.audio.ambience({ rain: 0.5, wind: 0.25 }, 2);
      game.audio.music('ibaba', 2);
      game.fadeTo(0, 1.6);
    });
    if (news.length) await game.ui.say(null, news.join(' '));
    game.autosaveSoon();
  }
}
