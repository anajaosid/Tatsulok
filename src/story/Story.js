// Every conversation, quest beat and story interaction lives here.

import { NOTES } from '../data/notes.js';
import { TALKS } from './talks.js';

export class Story {
  constructor(game) {
    this.game = game;
    this.busy = false;
  }

  get locked() {
    const g = this.game;
    return this.busy || g.dead || !!g.director || g.dialogue.active || !!g.ui.dialogueOpen;
  }

  run(scene, opts) {
    this.busy = true;
    return this.game.dialogue
      .run(scene.bind(this), opts)
      .catch(() => undefined)
      .finally(() => {
        this.busy = false;
      });
  }

  /** Run a one-question scene and resolve with the chosen index. */
  choose(options, opts) {
    return this.run(async (d) => d.choose(options, opts));
  }

  /* --------------------------- lifecycle --------------------------- */

  start() {
    const g = this.game;
    const s = g.state;
    s.flags.woken = true;
    if (!g.inventory.has('flashlight')) g.inventory.add('flashlight', 1, { silent: true });
    if (!g.inventory.has('lata')) g.inventory.add('lata', 3, { silent: true });
    if (!g.quests.started('m1')) g.quests.start('m1');
    g.ui.titleCard('IBABA', 'Ang mga nasa ilalim', 4.5);
    g.toast(`${g.input.label('left')}${g.input.label('right')} Gumalaw · ${g.input.label('interact')} Makipag-ugnayan · ${g.input.label('flashlight')} Flashlight · ${g.input.label('inventory')} Gamit`, { kind: 'info', duration: 10 });
    g.audio.music('ibaba', 3);
    g.audio.ambience({ rain: 0.55, wind: 0.3, city: 0.25 }, 3);
  }

  resume() {
    const g = this.game;
    if (!g.inventory.has('flashlight')) g.inventory.add('flashlight', 1, { silent: true });
    if (!g.inventory.has('lata')) g.inventory.add('lata', 1, { silent: true });
    if (g.state.flags.woken && !g.quests.started('m1') && !g.quests.started('m2')) g.quests.start('m1');
    g.audio.music('ibaba', 1);
  }

  onLoad() {
    this.resume();
  }

  update() {
    const g = this.game;
    if (g.mode !== 'playing' || this.locked) return;
    const s = g.state;
    const p = g.player.pos;
    const level = g.sceneManager.currentLevel;

    // The ghost at the foot of the staircase - first crossing after the radio.
    if (level === 'ibaba' && !s.flags.ghostDone && g.quests.started('m2') &&
        Math.abs(p.x - 29.6) < 7 && Math.abs(p.y) < 2.5) {
      s.flags.ghostSeen = true;
      this.run(async (d) => {
        g.audio.play('whisper', { volume: 0.5 });
        await d.wait(0.4);
        await d.narrate('May nakatayo sa tapat ng hagdan. Mapagod ang balikat — pero nakangiti.');
        await d.narrate('Si Tatay. Lumingon siya, at nawala sa usok ng ulan.');
        s.flags.ghostSeen = false;
        s.flags.ghostDone = true;
        g.social.log('Nakita mo si Tatay sa eskinita. O ang diwa niya.', 'warn');
      }).catch(() => {});
      return;
    }

    // First time you REACH the landing — by rail or by walking up the steps —
    // the middle flight knocks out of line (rider path fires via rail onEnd;
    // this catches everyone else; m3Stuck inside midStairs dedupes).
    if (level === 'ibaba' && !g.player.rail && !s.flags.m3Stuck && g.quests.is('m3', 0) &&
        p.x > 43.6 && p.x < 48.6 && p.y > 9 && p.y < 11.5) {
      this.midStairs();
      return;
    }

    // The trail through the Tuktok (m6 → m7), whichever way you got up here.
    if (level === 'tuktok' && !s.flags.tuktokWired && g.quests.started('m6')) {
      s.flags.tuktokWired = true;
      if (!g.quests.done('m6')) g.quests.complete('m6');
      if (!g.quests.started('m7')) g.quests.start('m7');
    }

    // Tatay at the Tuktok - the sighting that starts the trail (m7).
    if (level === 'tuktok' && g.quests.is('m7', 0) && !s.flags.tataySpotted &&
        Math.abs(p.x - 14) < 9 && Math.abs(p.y - 60) < 3) {
      this.run(async (d) => {
        s.flags.tataySpotted = true;
        g.audio.play('gaze', { volume: 0.6 });
        g.quests.advance('m7');
        await d.wait(0.3);
        await d.narrate('Doon siya. Ang likod ni Tatay — patungo sa dulo ng daan. Parang walang nakakakita sa kanya kundi ikaw.');
        g.social.log('Nakita si Tatay sa Tuktok', 'info');
      }).catch(() => {});
      return;
    }
    if (level === 'tuktok' && s.flags.tataySpotted && !s.flags.tatayCaught &&
        Math.abs(p.x - 14) < 3.4 && Math.abs(p.y - 60) < 3) {
      this.run(async (d) => {
        s.flags.tatayCaught = true;
        g.audio.play('door_close', { volume: 0.6 });
        await d.narrate('Hinila siya ng dalawang bantay pabalik sa dilim. Hindi siya lumaban. Hindi ka rin niya napansin.');
        g.social.log('Dinala si Tatay pabalik. Hindi mo siya naabot.', 'bad');
      }).catch(() => {});
      return;
    }
  }

  balikSaIbaba() {
    /* handled by StealthSystem; kept for future guards */
  }

  /* ------------------------ staircase events ------------------------ */

  async pumpWater() {
    const g = this.game;
    const s = g.state;
    if (s.waterDay === s.day) {
      g.toast('Kumuha ka na ng tubig ngayong araw.', { kind: 'info' });
      return;
    }
    if (!g.social.pay(5, 'Igiban')) {
      g.audio.play('fail', { volume: 0.5 });
      g.toast('Kulang ang pera mo para sa ₱5.', { kind: 'warn' });
      return;
    }
    s.waterDay = s.day;
    g.inventory.add('tubig');
    g.audio.play('splash', { volume: 0.6 });
    g.toast('Nakuha: Bote ng Tubig (₱5)', { kind: 'item', icon: 'tubig' });
    g.autosaveSoon();
  }

  /** First time the player reaches the mid landing during act 3. */
  async midStairs() {
    const g = this.game;
    if (!g.quests.is('m3', 0) || g.state.flags.m3Stuck) return;
    g.state.flags.m3Stuck = true;
    await this.run(async (d) => {
      await d.narrate('Kumalampag ang buong istruktura. Parang may ibinaling na malaking buto sa loob ng pader.');
      g.audio.play('rumble', { volume: 0.8 });
      g.camera.shake(0.35);
      g.flashColor.set('#000000');
      g.flashEffect('flash', 0.5, 0.5);
      const handle = await g.audio.voice('pa_rotate');
      const text = g.audio.lineText('pa_rotate');
      g.ui.subtitle('P.A.', text);
      await d.wait(Math.min(handle.duration + 0.6, 9));
      g.ui.clearSubtitle(text);
      await g.world.setModule('spine', 1, { duration: 3 });
      await d.narrate('Huminto ang kalahating hagdan sa gitna ng hangin. May pingga sa landing — kailangan mong ihanay ito.');
      if (g.quests.is('m3', 0)) g.quests.advance('m3');
    });
    g.autosaveSoon();
  }

  async useSpineLever() {
    const g = this.game;
    if (g.world.modules.get('spine')?.anim) {
      g.toast('Umaandar pa ang hagdan — sandali lang.', { kind: 'info' });
      return;
    }
    if (g.state.flags.m3Aligned) {
      g.toast('Nakaayos na ang hagdan.', { kind: 'good' });
      return;
    }
    await this.run(async (d) => {
      await d.narrate('Hinawakan mo ang pingga. Mabigat — parang may pumipigil. Ngunit hila mo pa rin.');
      g.audio.play('lever', { volume: 0.8 });
      g.camera.shake(0.2);
      g.state.flags.m3Aligned = true; // gate opens; the anim itself still blocks boarding
      await g.world.setModule('spine', 0, { duration: 3.5 });
      await d.narrate('Bumalik ang hagdan sa lugar niya. Tumunog ang bakal na parang nagpapasalamat.');
      if (g.quests.is('m3', 1)) g.quests.advance('m3');
      g.social.reputation(2, 'Naayos ang gitnang hagdan');
    });
    g.autosaveSoon();
  }

  async topOfStairs() {
    const g = this.game;
    if (g.quests.is('m3', 2) || g.quests.is('m3', 1)) {
      g.quests.complete('m3');
      if (!g.quests.started('m4')) g.quests.start('m4');
      g.social.log('Umakyat ka patungong Gitna', 'good');
    }
  }

  /* ---------------------------------------------------------------- */

  /* ------------------------------ talk ------------------------------ */

  async talk(npc) {
    const fn = TALKS[npc.id];
    if (fn) return this.run((d) => fn.call(this, d, npc), { npc });
    return this.run(
      async (d) => {
        const g = this.game;
        const rel = g.social.relOf(npc.id);
        await d.say(npc.id, rel > 20 ? 'Elias! Kumusta ka na, anak?' : rel < -10 ? 'Ano na naman?' : 'Kumusta, Elias?');
        await d.say(npc.id, pickOne(g, npc.id));
      },
      { npc },
    );
  }

  /* --------------------------- interactables ------------------------ */

  async playTape(id) {
    const g = this.game;
    const text = g.audio.lineText(id) || '...';
    const num = id.replace('tape_', '');
    await this.run(async (d) => {
      g.audio.play('radio_tune', { volume: 0.4 });
      await d.narrate(`Pinindot mo ang play. Nag-angat ang ingay ng tape... (Teyp ${num})`);
      await d.say('tatay', text, { voice: id, name: `Tatay (teyp ${num})` });
      g.social.log(`Narinig ang teyp ${num} ni Tatay`, 'info');
    });
    if (id === 'tape_1' && !g.state.flags.tape1) {
      g.state.flags.tape1 = true;
      if (!g.quests.started('kulas')) g.quests.start('kulas');
    }
    if (id === 'tape_5') g.state.flags.tape5 = true;
    g.autosaveSoon();
  }

  async homeRadio() {
    const g = this.game;
    if (g.quests.is('m1', 3)) {
      g.quests.advance('m1');
      await this.run(async (d) => {
        g.audio.play('radio_tune', { volume: 0.5 });
        await d.narrate('Bumukas ang radyo. May balita mula sa lahat ng antas.');
        await d.say('radio', g.audio.lineText('radio_1'), { voice: 'radio_1', name: 'Radyo Tatsulok' });
        await d.say('elias', '“Sa lahat ng antas.” Parang iisa lang ang boses.');
      });
      g.state.flags.radio1 = true;
      g.quests.complete('m1');
      if (!g.quests.started('m2')) g.quests.start('m2');
    } else {
      await this.run(async (d) => {
        g.audio.play('radio_tune', { volume: 0.4 });
        await d.say('radio', g.audio.lineText(['radio_1', 'radio_2', 'radio_3'][g.state.day % 3]), { voice: ['radio_1', 'radio_2', 'radio_3'][g.state.day % 3], name: 'Radyo Tatsulok' });
      });
    }
  }

  async lookAtPhoto() {
    const g = this.game;
    await this.run(async (d) => {
      await d.narrate('Litrato sa nasisirang frame. Si Tatay, si Nanay, ikaw at Bea. Naka-smile lahat — noong may araw pa sila.');
      if (!g.inventory.has('photo') && !g.state.flags.photoSeen) {
        g.inventory.add('photo');
        g.state.flags.photoSeen = true;
      }
      if (!g.state.notes.includes('unan')) {
        g.state.notes.push('unan');
        g.audio.play('paper', { volume: 0.6 });
        await d.note(NOTES.unan.title, NOTES.unan.body);
        g.social.log('Nakita mo ang liham ni Tatay sa ilalim ng unan', 'info');
      }
    });
    g.autosaveSoon();
  }

  async trySleep(place) {
    const g = this.game;
    const s = g.state;
    if (s.flags.night) {
      const i = await this.choose(
        [
          { label: 'Matulog na', hint: 'Lumipas ang gabi' },
          { label: 'Hindi pa', hint: 'Manatiling gising' },
        ],
        { speakerId: 'elias' },
      );
      if (i !== 0) return;
    } else {
      const i = await this.choose(
        [
          { label: 'Magpahinga muna', hint: 'Mabawasan ang pagod (hindi pa gabi)' },
          { label: 'Hindi pa oras', hint: 'Magpatuloy' },
        ],
        { speakerId: 'elias' },
      );
      if (i !== 0) return;
    }
    await this.run(async (d) => {
      await d.narrate('Humarap ka sa nakapirming kama. Sandaling huminto ang tatsulok sa paligid mo.');
      const news = g.social.endDay();
      s.flags.night = false;
      s.stats.health = Math.min(100, s.stats.health + 35);
      s.stats.stamina = 100;
      s.hunger = Math.max(25, s.hunger - 25);
      g.audio.play('rooster', { volume: 0.4, delay: 0.8 });
      await d.narrate(`Araw ${s.day}. Umaga na naman.`);
      for (const n of news) await d.narrate(n);
      if (!g.quests.started('m2') && g.state.flags.radio1 && !g.quests.done('m1')) g.quests.start('m2');
    });
    g.fadeTo(1, 0.6);
    await g.scheduler.wait(0.7);
    g.fadeTo(0, 1.4);
    g.autosaveSoon();
  }

  async useSchoolLever() {
    const g = this.game;
    if (!g.inventory.has('susi_ikot')) {
      await this.run(async (d) => {
        await d.narrate('Kulang ng pihit ang lumang pihitan. May hugis ng turnilyo sa gitna — kailangan mo ng bagay na kasya doon.');
        if (!g.quests.started('school') && g.quests.done('gumamela')) g.quests.start('school');
      });
      return;
    }
    if (g.world.moduleState('school_wing') === 1) {
      g.toast('Nakaikot na ang silid.', { kind: 'info' });
      return;
    }
    await this.run(async (d) => {
      await d.narrate('Isinaksak mo ang Susi ng Ikot. Kumalas ang alikabok, at nagsimulang gumulong ang buong pakpak ng paaralan.');
      g.audio.play('gears', { volume: 0.8 });
      g.camera.shake(0.25);
      await g.world.setModule('school_wing', 1, { duration: 4 });
      g.audio.play('lever', { volume: 0.6 });
      await d.narrate('Huminto ito nang patag. Ang dating pader, naging sahig. Ang dating bakuran, naging pintuan.');
      g.state.flags.schoolRotated = true;
      if (g.quests.started('school')) g.quests.advance('school');
    });
    g.autosaveSoon();
  }

  async enterClassroom() {
    const g = this.game;
    const s = g.state;
    if (!s.flags.classroomDone) {
      await this.run(async (d) => {
        g.player.enterDoor(-79.2, -4.6);
        g.audio.play('door_open', { volume: 0.7 });
        await d.narrate('Loob ng Silid 6-B. Halos walang gamit. Sa sahig, may upos ng kandila at puro alikabok ang mesa ng guro.');
        await d.say('elias', 'Sino ang nandito? Bakit may bagong upos?');
        if (!s.notes.includes('guro')) {
          s.notes.push('guro');
          g.audio.play('paper', { volume: 0.6 });
          await d.note(NOTES.guro.title, NOTES.guro.body);
        }
        if (!g.inventory.has('tape_2')) {
          g.inventory.add('tape_2');
          await d.narrate('Sa ilalim ng mesa: isang cassette. “Pundasyon.”');
        }
        s.flags.classroomDone = true;
        g.social.reputation(4, 'May nahanap sa lumang paaralan');
        if (g.quests.started('school')) g.quests.complete('school');
      });
    } else {
      await this.run(async (d) => d.narrate('Walang bago. Tumatakbo pa rin ang orasan sa pader — o iyon lang ang akala mo.'));
    }
    g.autosaveSoon();
  }

  async useTiltedHouse() {
    const g = this.game;
    const s = g.state;
    if (g.world.moduleState('tilted_house') === 0) {
      if (!g.inventory.has('susi_ikot')) {
        await this.run(async (d) => d.narrate('Nakataas ang pinto sa itaas ng pader. May pihit na kasya sa lumang tornilyo — kailangan mo ng Susi ng Ikot.'));
        return;
      }
      await this.run(async (d) => {
        await d.narrate('Isinaksak mo ang susi sa pihitan ng bahay. Unti-unting gumalaw ang buong bahay...');
        g.audio.play('gears', { volume: 0.75 });
        g.camera.shake(0.2);
        await g.world.setModule('tilted_house', 1, { duration: 3.5 });
        await d.narrate('Bumagsak ang pinto sa lupa. Pumapasok ang hangin sa loob.');
        if (!g.inventory.has('litrato')) {
          g.inventory.add('litrato');
          await d.narrate('Sa loob, may kahon ng mga lumang litrato. “Mga Litrato ni Lola Pacing.” Parang hinahanap niya ito.');
        }
        s.flags.tiltedHouse = true;
        if (g.quests.started('pacing')) g.quests.advance('pacing');
        g.social.reputation(3, 'Naibalik ang nawawalang litrato sa eskinita');
      });
      return;
    }
    await this.run(async (d) => d.narrate('Puno ng alikabok ang loob. Wala nang iba pa kaysa sa mga litrato.'));
  }

  async secretGate() {
    const g = this.game;
    const s = g.state;
    if (s.flags.secretStairs) {
      g.toast('Bukas ang lihim na hagdan. Gamitin ang W/S sa may hagdan.', { kind: 'good' });
      return;
    }
    if (!s.flags.drawingSeen || !g.inventory.has('susi_ikot')) {
      await this.run(async (d) => {
        await d.narrate('Kalawangin ang tarangkahan. “BAWAL PUMASOK.” May bakas ng kamay na matagal nang hindi nagbukas.');
        if (s.flags.drawingSeen && !g.inventory.has('susi_ikot')) await d.narrate('Sinabi ni Bea na may lihim na hagdan dito. Kailangan mo ng paraan para buksan ang bolt.');
      });
      return;
    }
    await this.run(async (d) => {
      await d.narrate('Ginamit mo ang Susi ng Ikot sa bolt ng tarangkahan. Tumunog ang kalawang — at bumukas ang daan pataas.');
      g.audio.play('gate', { volume: 0.8 });
      s.flags.secretStairs = true;
      g.social.log('Nabuksan ang lihim na hagdan sa labahan', 'good');
      g.toast('Nabuksan ang lihim na hagdan (W para umakyat).', { kind: 'good', duration: 6 });
    });
    g.autosaveSoon();
  }

  async pickFlower() {
    const g = this.game;
    const s = g.state;
    await this.run(async (d) => {
      await d.narrate('Dahan-dahan mong tinakal ang gumamela mula sa bitak. Totoo ang kulay. Totoo ang halimuyak.');
      g.inventory.add('gumamela');
      g.world.flower.visible = false;
      g.audio.play('pickup', { volume: 0.5 });
      g.social.reputation(5, 'May tunay na bulaklak sa bahang guho');
      await d.narrate('“Para kay Bea.” Sa unang pagkakataon, may dala kang regalo na hindi binili.');
      if (!g.quests.started('gumamela')) g.quests.start('gumamela');
      if (g.quests.stage('gumamela') === 0) g.quests.advance('gumamela');
    });
    g.autosaveSoon();
  }

  async marketStall(level) {
    const g = this.game;
    const goods = level === 'ibaba'
      ? [
          { id: 'pandesal', price: g.social.price(10) },
          { id: 'noodles', price: g.social.price(22) },
          { id: 'tubig', price: g.social.price(10) },
          { id: 'gamot', price: g.social.price(90) },
        ]
      : [
          { id: 'noodles', price: g.social.price(22) },
          { id: 'tubig', price: g.social.price(10) },
        ];
    await this.shop(
      goods,
      level === 'ibaba' ? 'Ano ang kailangan mo, anak? May sardinas, may noodles, may gamot.' : 'Bili ka lang. Panis na ang mga ito kagabi pa.',
      'tindera',
    );
  }

  /* --------------------- act 2 and 3 (Gitna → Tugatog) ------------- */

  /** m5 stage 1: slip into the Records Room and copy the relocation list. */
  async recordsRoom() {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m5', 1) && !g.inventory.has('listahan')) {
      await this.run(async (d) => {
        await d.narrate('Takas ang bantay sa pasilyo. Walang alarm sa pinto ng Records Room.');
        g.audio.play('door_open', { volume: 0.5 });
        await d.wait(0.8);
        await d.narrate('Mga folder: "RELOKASYON — IBABA." Kinopya mo ang buong listahan sa papel mo.');
        g.audio.play('paper', { volume: 0.7 });
        g.inventory.add('listahan');
        g.quests.advance('m5');
        g.audio.play('door_close', { volume: 0.5 });
        g.social.reputation(3, 'Nakopya ang Listahan ng Relokasyon');
        g.social.log('May kopya ka na ng listahan. Kailangan mong ibala sila.', 'info');
        g.toast('Nakuha: Listahan ng Relokasyon', { kind: 'item', icon: 'listahan' });
      });
      g.autosaveSoon();
      return;
    }
    await this.run(async (d) => {
      await d.narrate('Mga file na puro pangalan at address. Walang mukha. Walang kuwento.');
    });
  }

  /** m6: the service ladder at x86 - one of three ways up. */
  async ascendTuktok() {
    const g = this.game;
    const s = g.state;
    if (s.flags.tuktokOpen) {
      g.toast('Pindutin ang W sa hagdan para umakyat.', { kind: 'info' });
      return;
    }
    const routes = [];
    if (g.inventory.has('susi_ikot')) routes.push('ang Susi ng Ikot');
    if (g.inventory.has('imbitasyon')) routes.push('ang imbitasyon ni Don Aurelio');
    if (s.flags.joyPass) routes.push('ang pass ni Ate Joy');
    if (!routes.length) {
      await this.run(async (d) => {
        await d.narrate('Naka-lock ang serbisyong hagdan. Tatlong paraan ang umaakyat dito: isang imbitasyon mula sa Tuktok, ang Susi ng Ikot ni Tatay, o ang pass ni Ate Joy.');
      });
      return;
    }
    await this.run(async (d) => {
      await d.narrate(`Binuksan mo ang lagusan gamit ang ${routes[0]}. Tumunog ang bakal — at bumuka ang daan pataas.`);
      g.audio.play('gate', { volume: 0.7 });
      s.flags.tuktokOpen = true;
      g.social.log('Bukas na ang daan papuntang Tuktok', 'good');
    });
    g.toast('Bukas ang hagdan sa Tuktok — pindutin ang W', { kind: 'good', duration: 6 });
    g.autosaveSoon();
  }

  /** Joy's permit at the Munisipyo. */
  async munisipyo() {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('joy', 0)) {
      await this.run(async (d) => {
        await d.narrate('Pila, numero, at pirmahan. Matapos ang mahabang pagtatiis...');
        g.audio.play('paper', { volume: 0.6 });
        await d.wait(0.7);
        await d.narrate('Nakuha mo ang rekord ng permit ni Ate Joy. Pirmado na ng tagapagpaganap.');
        g.audio.play('stamp', { volume: 0.8 });
        s.flags.joyPermit = true;
        g.quests.advance('joy');
        g.social.reputation(2, 'Naayos ang permit ni Ate Joy');
        g.toast('Nakuha: Permit ni Ate Joy', { kind: 'item', icon: 'clearance' });
      });
      g.autosaveSoon();
      return;
    }
    await this.run(async (d) => d.narrate('Puno ng pila at pahabol na pirmahan. Walang bago para sa iyo.'));
  }

  /** Isabel's gate key in the HQ safe. */
  async hqSafe() {
    const g = this.game;
    if (g.quests.is('isabel', 1) && !g.inventory.has('access_card')) {
      await this.run(async (d) => {
        await d.narrate('Bukas ang lagayan. May access card na nakalawit — ang susi ng gate sa silid ni Don Aurelio.');
        g.audio.play('pickup', { volume: 0.6 });
        g.inventory.add('access_card');
        g.quests.advance('isabel');
        g.toast('Nakuha: Access Card', { kind: 'item', icon: 'access_card' });
      });
      g.autosaveSoon();
      return;
    }
    await this.run(async (d) => d.narrate('Mga susi at card. Naka-lock ang iba — hindi sa iyo.'));
  }

  /** m7 stage 1: drop into the facility under the garden. */
  async useFacility() {
    const g = this.game;
    if (g.quests.active('m7')) {
      await this.run(async (d) => {
        if (g.quests.is('m7', 1)) g.quests.advance('m7');
        await d.narrate('Binuksan ang mabigat na takip. Malamig ang hangin mula sa ibaba — amoy ng luma at bakal.');
        g.audio.play('gate', { volume: 0.6 });
      });
      g.fadeTo(1, 0.5);
      await g.scheduler.wait(0.6);
      g.player.place(-48, 47, -4.2);
      g.fadeTo(0, 0.9);
      g.autosaveSoon();
      return;
    }
    await this.run(async (d) => d.narrate('Mabigat ang takip. Parang sarado ito mula sa loob.'));
  }

  async leaveFacility() {
    const g = this.game;
    g.fadeTo(1, 0.45);
    await g.scheduler.wait(0.55);
    g.player.place(-48, 60, 0.4);
    g.fadeTo(0, 0.9);
  }

  /** m7 stage 2: Tatay's empty bed - and the last tape. */
  async findTatay() {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m7', 2)) {
      await this.run(async (d) => {
        g.audio.play('whisper', { volume: 0.5 });
        await d.narrate('Higaan lamang. Wala nang tao. Ngunit sa ilalim ng unan — isang cassette.');
        await d.wait(0.8);
        if (!g.inventory.has('tape_5')) {
          g.inventory.add('tape_5');
          g.audio.play('pickup', { volume: 0.6 });
          await d.narrate('Nakasulat sa kahon: "Gising."');
          g.toast('Nakuha: Teyp ni Tatay #5', { kind: 'item', icon: 'tape_5' });
        }
        await d.narrate('Hindi na siya rito. Pero alam mo na ngayon — may daan pa hanggang dulo.');
        g.quests.complete('m7');
        if (!g.quests.started('m8')) g.quests.start('m8');
        s.flags.tugatogOpen = true;
        g.social.log('Wala si Tatay sa pasilidad. May teyp siyang iniwana.', 'warn');
      });
      g.autosaveSoon();
      return;
    }
    await this.run(async (d) => d.narrate('Lumang kama at kalawangin na lagayan. Walang iba.'));
  }

  async useTugatogStair() {
    const g = this.game;
    const s = g.state;
    if (s.flags.tugatogOpen) {
      g.toast('Pindutin ang W para umakyat sa Tugatog.', { kind: 'info' });
      return;
    }
    if (g.quests.started('m8')) {
      s.flags.tugatogOpen = true;
      g.toast('Bukas ang hagdan — pindutin ang W', { kind: 'good' });
      return;
    }
    await this.run(async (d) => {
      await d.narrate('Sarado ang pribadong hagdan. Walang tatawag sa iyo pataas — hindi ka pa handa sa dulo.');
    });
  }

  /* ------------------------------ shop ------------------------------ */

  async shop(goods, greeting, speakerId = 'nena') {
    const g = this.game;
    await this.run(async (d) => {
      await d.say(speakerId, greeting);
      for (;;) {
        const money = g.state.money;
        const options = goods.map((good) => {
          const item = g.inventory.list().find((i) => i.id === good.id);
          return {
            label: `${item ? item.name + (item.count > 1 ? ` ×${item.count}` : '') : ITEM_NAME(good.id)} — ${good.price}`,
            hint: money >= good.price ? undefined : 'Kulang ang pera',
            disabled: money < good.price,
          };
        });
        options.push({ label: 'Maraming salamat. Alis na ako.' });
        const i = await d.choose(options, { speakerId, prompt: `Pera mo: ${money}` });
        if (i >= goods.length) break;
        const good = goods[i];
        if (!g.social.pay(good.price, 'Bili')) {
          await d.say(speakerId, 'Kulang pa ang dala mo. Umuwi ka muna.');
          break;
        }
        g.inventory.add(good.id);
        g.audio.play('coin', { volume: 0.5 });
        if (good.id === 'gamot') {
          const ob = g.social.obligations.find((o) => o.id.startsWith('gamot'));
          if (ob && !g.state.flags.medsGiven) g.social.settle(ob.id);
        }
      }
    });
    g.autosaveSoon();
  }
}

function ITEM_NAME(id) {
  return { pandesal: 'Pandesal', noodles: 'Cup Noodles', tubig: 'Tubig', gamot: 'Gamot', bateria: 'Baterya', relief: 'Relief Pack' }[id] || id;
}

function pickOne(g, id) {
  const pool = {
    nena: ['Ang bigas, mahal pa rin.', 'Bayad muna bago kuha.', 'Kumusta ang ina mo?'],
    luz: ['May listahan na naman sila.', 'Kung may kailangan, sabihin mo.'],
    boyet: ['Laro tayo bukas, ha?', 'Wala namang pupuntahan dito.'],
    sebo: ['Noong bata pa ako, may araw pa.', 'Ang hagdan na iyan, matagal na.'],
    dodong: ['Pahintulot muna.', 'May mga umaakyat nang walang papel.'],
    tambay: ['Wala namang trabaho.', 'May opening daw sa Gitna. Sabi-sabi lang.'],
    obrero: ['Mainit ang semento.', 'Kapag nag-away kami, gumagalaw ang pader.'],
    estudyante: ['Sarado ang 6-B.', 'May umiiyak sa pasilyo.'],
    tindera: ['Pili ka lang.', 'May bago kong dala kanina.'],
    labandera: ['Ang init ng tubig dito.', 'Salamat sa relief.'],
    nanay2: ['Dalawang anak ko, gutom pa rin.', 'Salamat, anak.'],
    tikboy: ['Ang bilis ko, kuya!', 'Wala nang ibang laro.'],
    inday: ['Nanay ko, nasa itaas.', 'Gusto kong makita siya.'],
    kulas: ['May narinig akong boses...', 'Hindi ko na alam kung ano ang totoo.'],
    salcedo: ['Bilisan mo ang filing.', 'May bagong listahan tayo.'],
    rina: ['Kailangan ko ng pera...', 'Hindi ako makakatagal dito.'],
    marco: ['Isang tao na lang ang kasama ko.', 'Huwag kang magtiwala.'],
    joy: ['Naabot ko na yung pabor.', 'Kumusta si Tatay?'],
    isabel: ['Ang bintana ko ay pinta.', 'Naririnig ko kayo sa baba minsan.'],
    belen: ['May anak akong naiwan sa court.', 'Liham... may liham akong dala.'],
  }[id] || ['Kumusta ka, Elias?', 'Ingat ka sa labas.'];
  return pool[Math.floor(Math.random() * pool.length)];
}
