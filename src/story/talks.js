// Conversations with the cast. Each entry: async (d, npc) using d.say/d.choose.

import { NOTES } from '../data/notes.js';

const has = (g, id) => g.inventory.has(id);
const give = (g, id, n = 1) => g.inventory.add(id, n);
const take = (g, id, n = 1) => g.inventory.remove(id, n);

/** m5 stage 2: once every family on the list has been warned, the act turns. */
function warnDone(g, s) {
  const kulasOk = s.flags.warned_kulas || s.flags.kulasGone;
  if (!s.flags.warned_nena || !s.flags.warned_pacing || !kulasOk) return;
  if (g.quests.done('m5')) return;
  g.quests.complete('m5');
  if (!g.quests.started('m6')) g.quests.start('m6');
  s.flags.promoted = true;
  if (!g.inventory.has('imbitasyon')) g.inventory.add('imbitasyon');
  g.social.standing(5, 'Naitaas — Supervisor');
  g.social.log('Naihatid ang babala sa listahan. May bagong sulat para sa iyo.', 'good');
  g.toast('Trabaho: Supervisor — ₱650 kada araw', { kind: 'good', duration: 6 });
  setTimeout(() => g.toast('Nakuha: Imbitasyon ni Don Aurelio', { kind: 'item', icon: 'imbitasyon' }), 1600);
  g.autosaveSoon();
}

export const TALKS = {
  /* =============================== IBABA =============================== */

  async nanay(d) {
    const g = this.game;
    const s = g.state;
    if (!s.flags.naTalked) {
      s.flags.naTalked = true;
      await d.say('nanay', 'Gising ka na, anak? Kumain ka muna bago ka umalis.');
      await d.say('elias', 'Sige, Nanay. May bibilhin lang ako sa baba.');
      if (g.quests.is('m1', 0)) g.quests.advance('m1');
      return;
    }
    if (has(g, 'gamot') && !s.flags.medsGiven) {
      take(g, 'gamot');
      s.flags.medsGiven = true;
      s.flags.nanaySick = false;
      const ob = g.social.obligations.find((o) => o.id.startsWith('gamot'));
      if (ob) g.social.forgive(ob.id);
      g.social.rel('nanay', 8);
      await d.say('nanay', 'Naku, anak — salamat. Ang ubo ko, para bang may nakaupo sa dibdib ko.');
      await d.say('elias', 'Uminom ka na, Nanay. Ako na ang bahala.');
      g.toast('Naibigay ang gamot kay Nanay.', { kind: 'good' });
      return;
    }
    if (g.quests.is('m1', 2) || (has(g, 'tubig') && g.quests.is('m1', 1))) {
      if (g.quests.is('m1', 1)) g.quests.advance('m1');
      await d.say('nanay', 'Nakuha mo ang tubig. Salamat, anak. Nasa radyo na naman kanina — “manatili sa nakatalagang antas.”');
      await d.say('elias', 'Pakinggan ko mamaya, Nanay.');
      if (g.quests.is('m1', 2)) g.quests.advance('m1');
      return;
    }
    if (s.flags.nanaySick && !has(g, 'gamot')) {
      await d.say('nanay', 'Ok lang, anak. Ubo lang ito. Wag mo nang ipagpaliban ang pag-aakyat mo.');
      return;
    }
    const rel = g.social.relOf('nanay');
    await d.say('nanay', rel > 30 ? 'Ingat ka palagi, anak. Ikaw na lang ang lakas ko.' : 'Kumain ka na ba? Huwag mong kalimutan, ha.');
    await d.say('elias', 'Sige, Nanay.');
  },

  async bea(d) {
    const g = this.game;
    const s = g.state;
    if (has(g, 'gumamela') && !s.flags.gumamelaGiven) {
      take(g, 'gumamela');
      s.flags.gumamelaGiven = true;
      g.social.rel('bea', 12);
      g.quests.complete('gumamela');
      await d.say('elias', 'Para sa iyo, Bea. Totoo siya. Hindi plastik.');
      await d.say('bea', 'Kuya!! Ang ganda! Lalagay ko sa bintana!');
      await d.wait(0.6);
      give(g, 'drawing');
      s.flags.drawingSeen = true;
      if (!s.notes.includes('drawing')) s.notes.push('drawing');
      await d.say('bea', 'Teka, para sa iyo ito. Guhit ko. Tingnan mo sa likod.');
      await d.note(NOTES.drawing.title, NOTES.drawing.body);
      await d.say('bea', 'May hagdan daw sa likod ng labahan. Lihim. Sinabi ni Kuya Ramil dati.');
      g.quests.start('school');
      return;
    }
    if (!s.flags.beaGreet) {
      s.flags.beaGreet = true;
      await d.say('bea', 'Kuya! Pumasok na ba tayo sa paaralan? Sabi nila, sarado na.');
      await d.say('elias', 'Soon, Bea. Aayusin ko.');
      return;
    }
    await d.say('bea', ['Gumamela! Meron daw sa bahang guho, kuya.', 'Gusto kong pumasok sa Silid 6-B.', 'Hindi ba nakakatakot ang mga nasa tuktok?'][Math.floor(Math.random() * 3)]);
    await d.say('elias', 'Mag-iingat ka, ha.');
  },

  async nena(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m5', 2) && has(g, 'listahan') && !s.flags.warned_nena) {
      s.flags.warned_nena = true;
      await d.say('elias', 'Aling Nena... may listahan ng relokasyon. Baka kasama kayo.');
      await d.say('nena', 'Naku, anak... Salamat sa babala. Mag-iingat kami. Hinding-hindi ko ito makakalimutan.');
      g.social.rel('nena', 12);
      g.social.reputation(2, 'Nabalaan ang sari-sari store');
      g.social.log('Nabalaan si Aling Nena sa listahan', 'good');
      warnDone(g, s);
      return;
    }
    await d.say('nena', 'Ano ba ang kailangan mo, anak? Pera muna bago kuha.');
    await this.shop(
      [
        { id: 'pandesal', price: g.social.price(10) },
        { id: 'tubig', price: g.social.price(10) },
        { id: 'noodles', price: g.social.price(22) },
        { id: 'gamot', price: g.social.price(90) },
        { id: 'bateria', price: g.social.price(35) },
        { id: 'baterya_radyo', price: g.social.price(60) },
      ],
      '',
      'nena',
    );
    if (g.quests.is('m1', 1) && !g.state.flags.nenaMedHint) {
      g.state.flags.nenaMedHint = true;
      await d.say('nena', 'May gamot akong bago para sa ubo ng nanay mo. ₱90 lang — pero sige, pwedeng utang kung malapit na tayo.');
    }
  },

  async luz(d) {
    const g = this.game;
    const s = g.state;
    // relief quest
    if (g.quests.active('relief')) {
      const given = ['liza', 'cora', 'tonyo', 'pacing'].filter((k) => s.flags[`relief_${k}`]);
      if (given.length >= 4) {
        if (!g.inventory.has('relief')) {
          take(g, 'relief', 4);
        }
        g.quests.complete('relief');
        g.social.rel('luz', 10);
        give(g, 'susi_ikot');
        await d.say('luz', 'Naiabot mo lahat. Salamat, Elias. Alam kong hindi biro ang maglakad mula dito hanggang court.');
        await d.say('luz', 'Teka — ito. Ang pihitan na iwan ni Ramon sa akin. Sabi niya, “kung kailanganin ni Elias, sa iyo lang.”');
        await d.say('elias', 'Susi ng Ikot... Salamat, Kapitana.');
        g.toast('Nakuha: Susi ng Ikot', { kind: 'item', icon: 'susi_ikot' });
        if (g.quests.started('school')) g.quests.advance('school');
        return;
      }
      await d.say('luz', `Naiabot mo na sa ${given.length} sa apat. Tuloy mo lang — may naghihintay sa court at sa labahan.`);
      return;
    }
    if (!g.quests.started('relief') && s.reputation >= -50) {
      const i = await d.choose([
        { label: 'Tumulong sa relief', hint: 'Ihatid ang packs sa listahan' },
        { label: 'Hindi na muna', hint: 'May iba akong gagawin' },
      ], { speakerId: 'luz', prompt: 'Kapitana Luz' });
      if (i === 0) {
        g.quests.start('relief');
        give(g, 'relief', 4);
        await d.say('luz', 'Apat na pack. Aling Liza sa court, Aling Cora sa labahan, Mang Tonyo sa sentro, at si Lola Pacing sa eskinita.');
        await d.say('luz', 'Huwag mong sabihin na galing sa akin. Baka bawiin pa.');
        return;
      }
      await d.say('luz', 'Sige. Kung kailangan mo ng pahintulot para umakyat, pumunta ka sa Barangay — ako na ang bahala.');
    }
    // clearance for the climb
    if (g.quests.is('m2', 0) && !has(g, 'clearance')) {
      const i = await d.choose([
        { label: 'Kailangan ko ng pahintulot na umakyat', hint: 'Para sa Gitna' },
        { label: 'Wala pa', hint: 'Alis muna' },
      ], { speakerId: 'luz', prompt: 'Kapitana Luz' });
      if (i === 0) {
        give(g, 'clearance');
        g.quests.advance('m2');
        g.audio.play('stamp', { volume: 0.7 });
        await d.say('luz', 'Narito ang clearance. Isang pirma, isang tatak — at isang buhay na nakaabang sa bawat akyat.');
        await d.say('elias', 'Salamat, Kapitana.');
        return;
      }
    }
    if (g.quests.is('m2', 1) && has(g, 'clearance')) {
      await d.say('luz', 'Ipakita mo lang kay Dodong sa paanan. Huwag kang mangamba — kilala ka niya.');
      return;
    }
    await d.say('luz', ['May listahan na naman sila.', 'Kumusta ang pamilya mo?', 'Kung may kailangan, nandito lang kami.'][Math.floor(Math.random() * 3)]);
  },

  async dodong(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m2', 1) && has(g, 'clearance')) {
      take(g, 'clearance');
      s.flags.cleared = true;
      g.quests.complete('m2');
      g.quests.start('m3');
      g.audio.play('stamp', { volume: 0.6 });
      await d.say('dodong', 'Clearance... pirma ni Luz. Sige, pumunta ka. Pero Elias — kapag narinig mong kumalampag ang hagdan, huwag kang titigil.');
      await d.say('elias', 'Bakit, Manong Dodong?');
      await d.say('dodong', 'Wala. Basta huwag kang titigil sa gitna.');
      return;
    }
    if (!s.flags.cleared) {
      await d.say('dodong', 'Wala kang pahintulot. Pumunta ka muna sa Barangay Hall. Hindi biro ang umakyat nang walang papel.');
      return;
    }
    await d.say('dodong', ['May mga umaakyat nang walang papel. Hindi na bumabalik.', 'Ingat ka sa gitna. Doon mas mabilis ang orasan.', 'Kumusta ang ina mo? Ubo pa rin?'][Math.floor(Math.random() * 3)]);
  },

  async kulas(d, npc) {
    const g = this.game;
    const s = g.state;
    if (s.flags.kulasGone) {
      await d.narrate('Wala si Mang Kulas. Ang radyo niya, wala rin. Parang hindi siya narito kailanman.');
      return;
    }
    if (g.quests.is('m5', 2) && has(g, 'listahan') && !s.flags.warned_kulas) {
      s.flags.warned_kulas = true;
      await d.say('elias', 'Mang Kulas... may listahan ng relokasyon. Kayo po at ang iba.');
      await d.say('kulas', 'Alam ko na, anak. Narinig ko na sa radyo. Tuloy ka lang — hindi nila tayo basta-basta madadala.');
      g.social.rel('kulas', 12);
      g.social.reputation(2, 'Nabalaan si Mang Kulas');
      g.social.log('Nabalaan si Mang Kulas sa listahan', 'good');
      warnDone(g, s);
      return;
    }
    if (has(g, 'baterya_radyo') && g.quests.is('kulas', 1)) {
      take(g, 'baterya_radyo');
      g.quests.advance('kulas');
      g.social.rel('kulas', 12);
      await d.say('elias', 'Nakuha ko ang baterya, Mang Kulas. Ito na.');
      await d.say('kulas', 'Anak... salamat. Wait lang, buksan ko.');
      g.audio.play('radio_tune', { volume: 0.5 });
      await d.wait(1.2);
      await d.say('kulas', '...bakit... bakit boses niya?');
      g.audio.voice('tb_kulas').then((v) => {
        g.ui.subtitle('Radyo', g.audio.lineText('tb_kulas'));
        v.finished.then(() => g.ui.clearSubtitle(g.audio.lineText('tb_kulas')));
      });
      await d.wait(6.5);
      await d.say('kulas', 'MARCEL! MARCEL, NANDITO KA?! Sumagot ka!');
      await d.wait(1.5);
      await d.say('elias', 'Mang Kulas... sino si Marcel?');
      await d.say('kulas', 'Ang asawa ko. Ang asawa ko... nasa Gitna siya. Pero ang boses... nasa radyo.');
      await d.wait(1);
      await d.narrate('Tumakbo si Mang Kulas paatras, papuntang Daanang Ilalim. Hindi mo na siya nasundan.');
      const p = npc.walkTo(-99, 2.6);
      await d.wait(2.2);
      s.flags.kulasGone = true;
      g.quests.advance('kulas');
      await p.catch(() => {});
      g.social.log('Nawala si Mang Kulas. may narinig siyang boses sa radyo.', 'bad');
      g.quests.complete('kulas', { failed: true });
      return;
    }
    if (g.quests.is('kulas', 0) && !has(g, 'baterya_radyo')) {
      await d.say('kulas', 'Elias, anak... may narinig akong boses sa radyo ko. Pero ubos ang baterya. Si Aling Nena, may benta daw.');
      g.quests.advance('kulas');
      return;
    }
    if (g.quests.is('kulas', 0)) {
      g.quests.advance('kulas');
    }
    await d.say('kulas', ['May narinig akong boses sa radyo...', 'Si Bea? Nandito siya kanina, naglalaro.', 'Hindi ko na alam kung ano ang totoo, anak.'][Math.floor(Math.random() * 3)]);
  },

  async boyet(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.done('boyet')) {
      await d.say('boyet', 'Salamat sa tulong, kuya Elias. Laro tayo bukas!');
      return;
    }
    if (!g.quests.started('boyet')) {
      const i = await d.choose([
        { label: 'Anong problema, Boyet?', hint: '' },
        { label: 'Paalam muna', hint: '' },
      ], { speakerId: 'boyet', prompt: 'Boyet' });
      if (i !== 0) return;
      await d.say('boyet', 'May nagsisingil daw sa akin. ₱200. Sabi ni Mang Tonyo, si Kolektor daw... sa Gitna daw siya nagtatrabaho.');
      const debt = g.social.obligation('boyet');
      if (!debt) g.social.owe({ id: 'boyet', label: 'Utang ni Boyet sa Kolektor', amount: 200, due: g.state.day + 1 });
      g.quests.start('boyet');
      return;
    }
    if (s.flags.boyetPaid) {
      await d.say('boyet', 'Bayad na ako, kuya! Hindi na nila ako kinukulit.');
      return;
    }
    const i = await d.choose([
      { label: 'Bayaran ang ₱200 ni Boyet', hint: `Pera mo: ${g.state.money}`, disabled: g.state.money < 200 },
      { label: 'Kausapin ang Kolektor', hint: 'Baka mabago ang usapan' },
      { label: 'Hindi pa', hint: '' },
    ], { speakerId: 'boyet', prompt: 'Utang ni Boyet' });
    if (i === 0) {
      if (g.social.pay(200, 'Utang ni Boyet')) {
        g.social.forgive('boyet');
        s.flags.boyetPaid = true;
        g.quests.complete('boyet');
        g.social.rel('boyet', 15);
        g.social.reputation(4, 'Nabayaran ang utang ni Boyet');
        await d.say('boyet', 'Salamat, kuya Elias! Ikaw na ang pinakamabait sa buong Ibaba!');
      }
    } else if (i === 1) {
      await d.say('boyet', 'Takot ako sa kanya... Pero sige, sasamahan kita kung gusto mo.');
      g.toast('Hanapin si Kolektor sa terminal sa Gitna.', { kind: 'quest' });
    }
  },

  async pacing(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m5', 2) && has(g, 'listahan') && !s.flags.warned_pacing) {
      s.flags.warned_pacing = true;
      await d.say('elias', 'Lola Pacing... may listahan ng relokasyon. Maghanda po kayo.');
      await d.say('pacing', 'Salamat, anak. Handa na kami. Nanatili tayo rito — hangga\'t may nananatili.');
      g.social.rel('pacing', 12);
      g.social.reputation(2, 'Nabalaan si Lola Pacing');
      g.social.log('Nabalaan si Lola Pacing sa listahan', 'good');
      warnDone(g, s);
      return;
    }
    if (g.quests.active('relief') && !s.flags.relief_pacing && g.inventory.has('relief')) {
      take(g, 'relief');
      s.flags.relief_pacing = true;
      g.social.rel('pacing', 8);
      await d.say('elias', 'Para sa inyo ito, Lola Pacing. Galing sa Barangay.');
      await d.say('pacing', 'Anak, salamat... Hindi ko inakala na may maiiwan pa sa amin.');
      return;
    }
    if (has(g, 'litrato')) {
      take(g, 'litrato');
      if (g.quests.started('pacing')) g.quests.complete('pacing');
      g.social.rel('pacing', 14);
      await d.say('elias', 'Lola Pacing... nahanap ko ang mga litrato mo sa nakatagilid na bahay.');
      await d.say('pacing', 'Anak... ito! Ito ang mga anak ko. Tatlo sila. Ngayon, isa na lang ang nakikita ko.');
      await d.wait(0.8);
      await d.say('pacing', 'Salamat, Elias. Alam ko kung saan ka pupunta. Huwag kang susuko, ha.');
      if (!g.inventory.has('tape_4')) {
        give(g, 'tape_4');
        await d.narrate('Ibinigay niya sa iyo ang isang lumang cassette. “Tuktok.”');
      }
      return;
    }
    if (!g.quests.started('pacing')) {
      await d.say('pacing', 'May mga litrato ako, anak... Nasa nakatagilid na bahay sa eskinita. Hindi ko na maabot ang pinto.');
      g.quests.start('pacing');
      return;
    }
    await d.say('pacing', ['Hindi ko na maabot ang pinto sa itaas.', 'May mga taong nawawala rito. Umuuwi na lang walang dala.', 'Tumulong ka, anak.'][Math.floor(Math.random() * 3)]);
  },

  async sebo(d) {
    const g = this.game;
    await d.say('sebo', 'Noong bata pa ako, may araw pa rito. Totoong araw, anak — hindi yung ilaw sa tuktok.');
    await d.say('sebo', 'Ang hagdan na iyan? Matagal na bago tayo ipinanganak. Ang mga nasa ibaba, hindi talaga umaakyat doon. Sila ang nagtatayo.');
    if (!g.state.flags.seboLore) {
      g.state.flags.seboLore = true;
      g.social.rel('sebo', 5);
      await d.say('elias', 'Sino ang nagtatayo, Lolo?');
      await d.say('sebo', 'Ang mga nawawala. Sila ang nagpapanatili sa pundasyon. Kaya tuwing may nawawala... mas matibay ang tatsulok.');
      g.social.log('Sinabi ni Lolo Sebo: ang mga nawawala ang nagpapanatili sa pundasyon', 'warn');
    }
  },

  async tindera(d) {
    const g = this.game;
    await this.marketStall('ibaba');
  },

  async labandera(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.active('relief') && !s.flags.relief_cora && g.inventory.has('relief')) {
      take(g, 'relief');
      s.flags.relief_cora = true;
      g.social.rel('labandera', 8);
      await d.say('elias', 'Para sa inyo ito, Aling Cora. Galing sa Barangay.');
      await d.say('labandera', 'Naku, anak... salamat. Akala ko, kalimutan na naman kami.');
      return;
    }
    await d.say('labandera', ['Ang init ng tubig dito.', 'Nawawala si Lito. Walang imik.', 'Salamat sa relief, ha.'][Math.floor(Math.random() * 3)]);
  },

  async tambay(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.active('relief') && !s.flags.relief_tonyo && g.inventory.has('relief')) {
      take(g, 'relief');
      s.flags.relief_tonyo = true;
      g.social.rel('tambay', 8);
      await d.say('elias', 'Mang Tonyo, ito ang share mo.');
      await d.say('tambay', 'Aba, Elias! Salamat, anak. Bihira ang ganito.');
      return;
    }
    await d.say('tambay', ['Wala namang trabaho, kaya dito lang kami.', 'May nagsabing may opening sa Gitna. Pero may nawawala doon.', 'Huwag kang magtiwala sa mga listahan, anak.'][Math.floor(Math.random() * 3)]);
  },

  async nanay2(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.active('relief') && !s.flags.relief_liza && g.inventory.has('relief')) {
      take(g, 'relief');
      s.flags.relief_liza = true;
      g.social.rel('nanay2', 8);
      await d.say('elias', 'Aling Liza, para sa inyo ito.');
      await d.say('nanay2', 'Salamat, anak. Dalawang beses na akong hindi nakakain nang maayos.');
      if (!g.inventory.has('tape_1')) {
        give(g, 'tape_1');
        await d.narrate('May cassette siyang itinabi. “Para kay Elias.” Galing daw sa Tatay mo bago siya umakyat.');
      }
      return;
    }
    await d.say('nanay2', ['Dalawang anak ko, gutom pa rin.', 'Salamat sa relief, ha.', 'Si Elias, di ba? Anak ni Rosa.'][Math.floor(Math.random() * 3)]);
  },

  async obrero(d) {
    const g = this.game;
    await d.say('obrero', ['Bakit ayaw nilang ayusin ang hagdan?', 'Mainit ang semento. Parang buhay.', 'Nawawala ang mga kasama namin sa baba. Sabi nila, “lumipat.”'][Math.floor(Math.random() * 3)]);
    if (!g.state.flags.obreroLore) {
      g.state.flags.obreroLore = true;
      await d.say('obrero', 'Kapag nag-aaway kami sa site, lumalambot ang pader. Parang... kinakain nila ang pag-aaway.');
      g.social.log('Narinig: lumalambot ang pader kapag may pag-aaway', 'warn');
    }
  },

  async estudyante(d) {
    const g = this.game;
    await d.say('estudyante', ['Sarado ang Silid 6-B.', 'May narinig akong umiiyak sa pasilyo.', 'Gusto kong umakyat paglaki ko. Sabi nila, pag umakyat ka, hindi ka na bababa.'][Math.floor(Math.random() * 3)]);
  },

  async tikboy(d) {
    const g = this.game;
    await d.say('tikboy', ['Ang bilis ko, kuya!', 'Wala nang ibang laro rito.', 'Huwag mo akong sabihin kay Nanay — naglalaro lang ako.'][Math.floor(Math.random() * 3)]);
    await d.say('elias', 'Mag-iingat ka, Tikboy.');
  },

  async inday(d) {
    const g = this.game;
    const s = g.state;
    if (has(g, 'liham') && s.flags.belenLetter) {
      take(g, 'liham');
      s.flags.belenReplied = true;
      if (g.quests.active('belen')) g.quests.advance('belen');
      await d.say('elias', 'Inday... may liham ang nanay mo. Yaya Belen. Nasa Tuktok siya.');
      await d.say('inday', 'NANAY!! Sabihin mo sa kanya... miss ko na siya. Gusto ko siyang makita.');
      g.social.rel('inday', 15);
      g.social.rel('belen', 5);
      return;
    }
    await d.say('inday', ['Nanay ko, nasa itaas.', 'Gusto kong makita siya.', 'Sabi nila, hindi na sila bumabalik pag umakyat na.'][Math.floor(Math.random() * 3)]);
  },

  async doktor_ib(d) {
    const g = this.game;
    await d.say('doktor_ib', ['Kung may sakit, pumunta ka sa Barangay.', 'Uminom ng tubig. Kumain. Huwag mong pabayaan ang katawan mo.', 'May mga kasamahan akong nawala sa baba. Walang imik.'][Math.floor(Math.random() * 3)]);
  },

  /* =============================== GITNA =============================== */

  async salcedo(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.is('m5', 0) && !has(g, 'listahan')) {
      const i = await d.choose([
        { label: 'Sige, gagawin ko ang listahan', hint: 'Kopyahin ang listahan sa Records Room' },
        { label: 'Hindi. Hindi ko gagawin iyon.', hint: 'Delikado' },
      ], { speakerId: 'salcedo', prompt: 'G. Salcedo' });
      if (i === 0) {
        s.flags.fired = false;
        g.social.standing(5, 'Tumanggap ng gawain kay Salcedo');
        g.quests.advance('m5');
        await d.say('salcedo', 'Mabuti. Records Room, gabi o araw — kung wala ang tagabantay, mas mabilis.');
        await d.say('salcedo', 'At Elias... huwag mong basahin habang nandoon ka. Baka hindi ka makatulog.');
        return;
      }
      s.flags.fired = true;
      g.social.standing(-4, 'Tinanggihan si Salcedo');
      g.toast('Natanggal ka sa Montemayor Holdings', { kind: 'warn', duration: 6 });
      g.social.log('Tinanggal ka sa trabaho. Walang notice.', 'bad');
      await d.say('salcedo', 'Matigas ang ulo mo. Katulad ng tatay mo. Bukas pa lang, wala ka nang talaan.');
      return;
    }
    if (g.quests.is('m4', 0)) {
      g.quests.advance('m4');
      s.job = 'sandigan';
      s.flags.hired = true;
      g.social.standing(4, 'Natanggap sa Montemayor Holdings');
      await d.say('salcedo', 'File clerk. ₱350 kada araw, may kaltas na “processing fee.” Isulat mo ang pangalan mo sa talaan.');
      await d.say('elias', 'Saan po ang Records Room?');
      await d.say('salcedo', 'Dulo, kanan. Huwag kang magtagal doon.');
      return;
    }
    if (g.quests.is('m4', 1)) {
      await d.say('salcedo', 'Records Room. Dulo, kanan. Isang oras lang ang binibigay ko.');
      return;
    }
    if (g.quests.is('m4', 2)) {
      g.quests.complete('m4');
      g.quests.start('m5');
      g.social.standing(3, 'Naitala ang mga file');
      await d.say('salcedo', 'Ayos. Malinis ang talaan mo. Alam mo bang may bagong listahan tayo ngayon?');
      await d.say('salcedo', 'Relokasyon. Mula Ibaba, patungong... mas malinis na lugar. Huwag kang mag-alala. Lahat sila, aakyat din.');
      return;
    }
    await d.say('salcedo', ['Bilisan mo ang filing.', 'May bagong listahan tayo.', 'Wala kang magagawa. Ganyan ang sistema.'][Math.floor(Math.random() * 3)]);
  },

  async rina(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.active('rina') && !s.flags.rinaHelped) {
      const i = await d.choose([
        { label: 'Ibigay ang ₱300', hint: `Pera mo: ${g.state.money}`, disabled: g.state.money < 300 },
        { label: 'Sige, ako na ang tatayo sa trabaho mo bukas', hint: 'Isang araw' },
        { label: 'Pasensya na, Rina', hint: '' },
      ], { speakerId: 'rina', prompt: 'Rina' });
      if (i === 0 && g.social.pay(300, 'Tulong kay Rina')) {
        s.flags.rinaHelped = true;
        g.social.rel('rina', 20);
        g.quests.complete('rina');
        await d.say('rina', 'Elias... salamat. Yung gamot ng anak ko, mabibili ko na.');
      } else if (i === 1) {
        s.flags.rinaWorked = true;
        g.social.rel('rina', 14);
        await d.say('rina', 'Talaga? Salamat. Ikaw na lang ang natitira kong kaibigan dito.');
      } else if (i === 2) {
        await d.say('rina', 'Sige... ganyan talaga.');
      }
      return;
    }
    if (!g.quests.started('rina')) {
      await d.say('rina', 'Elias... kailangan ko ng ₱300 para sa gamot ng anak ko. Wala na akong ibang mapagkakatiwalaan.');
      g.quests.start('rina');
      return;
    }
    await d.say('rina', ['Hindi ako makakatagal dito.', 'Si Ramon? Tinanggal daw siya. Walang notice.', 'Salamat sa tulong, Elias.'][Math.floor(Math.random() * 3)]);
  },

  async marco(d) {
    const g = this.game;
    await d.say('marco', ['Isang tao na lang ang kasama ko sa bahay.', 'Huwag kang magtiwala sa mga kasama mo dito.', 'May pinipilit silang pumirma sa listahan.'][Math.floor(Math.random() * 3)]);
  },

  async dizon(d) {
    const g = this.game;
    const s = g.state;
    if (s.notes.includes('guro') && !s.flags.lessonPlan) {
      const i = await d.choose([
        { label: 'Nahanap ko ang lesson plan sa Silid 6-B', hint: '' },
        { label: 'Wala pa', hint: '' },
      ], { speakerId: 'dizon', prompt: "Ma'am Dizon" });
      if (i === 0) {
        s.flags.lessonPlan = true;
        if (g.quests.started('dizon')) g.quests.complete('dizon');
        g.social.rel('dizon', 12);
        await d.say('dizon', 'Ito! “Ang Tatsulok — Grade 6.” Salamat, Elias. Muntik na nilang burahin ang tanong 3.');
        await d.say('elias', 'Ano ang tanong 3?');
        await d.say('dizon', '“Ano ang mangyayari kung sabay-sabay na bumitaw ang nagbubuhat?” Burahin daw. Hindi daw “koponan.”');
        return;
      }
    }
    if (!g.quests.started('dizon') && s.notes.includes('guro')) {
      g.quests.start('dizon');
    }
    await d.say('dizon', ['Nawala ang lesson plan ko.', 'Ang mga bata, naiiba na ang pananaw.', 'Tumulong ka sa paaralan, ha.'][Math.floor(Math.random() * 3)]);
  },

  async ong(d) {
    const g = this.game;
    const i = await d.choose([
      { label: 'Gusto mo bang umakyat talaga?', hint: '' },
      { label: 'Alis na ako', hint: '' },
    ], { speakerId: 'ong', prompt: 'Gng. Ong' });
    if (i !== 0) return;
    await d.say('ong', 'Lahat gusto ng Tuktok. Pero alam mo ba kung anong ginagawa nila doon? Wala silang ginagawa. Wala silang kailangan gawin.');
    await d.say('ong', 'Ang kailangan nila... ay ang nagugutom sa baba. Kaya huwag mong ibubunyag ang listahan. Baka may mawala sa atin.');
  },

  async joy(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.active('joy') && s.flags.joyPermit) {
      s.flags.joyPermit = false;
      s.flags.joyPass = true;
      g.quests.advance('joy');
      g.social.rel('joy', 12);
      await d.say('elias', 'Ate Joy... nakuha ko ang permit mo. Pirmado na.');
      await d.say('joy', 'Elias!! Salamat! Akala ko, wala na akong makakain sa Gitna.');
      await d.say('joy', 'Heto — pass ko sa serbisyo. Ipakita mo na lang sa hagdan pataas. Baka makatulong sa iyo.');
      g.toast('Nakuha: Pass ni Ate Joy (daan sa Tuktok)', { kind: 'item', icon: 'clearance' });
      return;
    }
    if (!g.quests.started('joy')) {
      await d.say('joy', 'Binawi daw ang permit ko. Sabi nila, “hindi ka pa sapat.” Eh gutom na ako.');
      g.quests.start('joy');
      return;
    }
    await d.say('joy', ['Naabot ko na yung pabor ni Salcedo.', 'Kumusta si Tatay?', 'May dala akong pagkain mula sa baba. Bawal daw.'][Math.floor(Math.random() * 3)]);
  },

  async kolektor(d) {
    const g = this.game;
    if (g.quests.active('boyet') && !g.state.flags.boyetPaid) {
      const i = await d.choose([
        { label: 'Bayaran ang utang ni Boyet (₱200)', hint: `Pera mo: ${g.state.money}`, disabled: g.state.money < 200 },
        { label: 'Pakiusapan', hint: 'Babayaran sa ibang araw' },
        { label: 'Alis muna', hint: '' },
      ], { speakerId: 'kolektor', prompt: 'Kolektor' });
      if (i === 0 && g.social.pay(200, 'Utang ni Boyet')) {
        g.social.forgive('boyet');
        g.state.flags.boyetPaid = true;
        g.quests.complete('boyet');
        g.social.rel('boyet', 15);
        await d.say('kolektor', 'Ayos. Sabihin mo kay Boyet, malinis na ang tala niya.');
        return;
      }
      if (i === 1) {
        g.social.standing(-2, 'Nakisipag sa Kolektor');
        await d.say('kolektor', 'Isang araw. Isa. Pagkalipas noon, tataas ang singil.');
        return;
      }
    }
    await d.say('kolektor', ['Utapos na ang linggo.', 'Sino pa ang may utang?', 'Huwag ka nang mag-away, Elias.'][Math.floor(Math.random() * 3)]);
  },

  async guardg(d) {
    const g = this.game;
    await d.say('guardg', ['Wala kang business dito.', 'Pumirma ka muna sa talaan.', 'Bawal ang mga nasa blacklist.'][Math.floor(Math.random() * 3)]);
  },

  async opisyal(d) {
    const g = this.game;
    await d.say('opisyal', ['Bakit nandito ka?', 'Sumunod ka sa mga patakaran.', 'Ang antas ay hindi para sa lahat.'][Math.floor(Math.random() * 3)]);
  },

  async commuter(d) {
    const g = this.game;
    await d.say('commuter', ['Siksikan na naman.', 'May nawala sa biyahe kanina.', 'Bawat araw, mas kaunti ang bumababa.'][Math.floor(Math.random() * 3)]);
  },

  async tsuper(d) {
    const g = this.game;
    if (!g.state.notes.includes('drayber')) {
      g.state.notes.push('drayber');
      g.audio.play('paper', { volume: 0.6 });
      await d.narrate('Nakita mo ang talaan ng drayber sa may upuan.');
      await d.note(NOTES.drayber.title, NOTES.drayber.body);
      return;
    }
    await d.say('tsuper', ['14 pataas. 12 pababa.', 'Huwag ka nang magbilang.', 'Sino ba ang nagbabayad ng mga naiwan?'][Math.floor(Math.random() * 3)]);
  },

  async manggagawa1(d) {
    const g = this.game;
    if (!g.state.notes.includes('manggagawa')) {
      g.state.notes.push('manggagawa');
      g.audio.play('paper', { volume: 0.6 });
      await d.note(NOTES.manggagawa.title, NOTES.manggagawa.body);
      return;
    }
    await d.say('manggagawa1', ['Bukas na naman ang rotation.', 'Naglalambot ang pader kapag nag-aaway kami.', 'Uuwi na ako bago gabi.'][Math.floor(Math.random() * 3)]);
  },

  async empleyado1(d) {
    const g = this.game;
    await d.say('empleyado1', ['Isang tao na lang ang kasama ko.', 'May mga nawawala sa opisina.', 'Huwag kang magpaalam ng maaga.'][Math.floor(Math.random() * 3)]);
  },

  async empleyado2(d) {
    const g = this.game;
    await d.say('empleyado2', ['May listahan sa Records Room.', 'Sinabi nila, huwag kong basahin.', 'Gusto ko nang umuwi.'][Math.floor(Math.random() * 3)]);
  },

  /* =============================== TUKTOK ============================== */

  async isabel(d) {
    const g = this.game;
    const s = g.state;
    if (g.quests.done('isabel')) {
      await d.say('isabel', 'Salamat, Elias. Ngayon ko lang nakita ang totoong langit.');
      return;
    }
    if (g.quests.is('isabel', 1) && has(g, 'access_card')) {
      take(g, 'access_card');
      g.quests.advance('isabel');
      g.social.rel('isabel', 20);
      await d.say('elias', 'Isabel... hawakan mo. Ito ang susi ng gate. Pwede ka nang lumabas.');
      await d.say('isabel', 'Lalabas ako? Tatay... hindi niya alam.');
      await d.wait(1);
      await d.say('isabel', 'Salamat, Elias. Kung makakita ka ng bukas na daan... huwag kang tumigil.');
      s.flags.isabelFreed = true;
      return;
    }
    if (!g.quests.started('isabel')) {
      await d.say('isabel', 'Ang bintana ko ay pinta. Ang araw ay ilaw. Alam ko, kasi narinig ko kayong mga nasa baba... tumatawa kayo.');
      await d.say('isabel', 'Gusto kong lumabas. Kahit isang beses. Pero naka-lock ang gate, at nasa kartilya ni Don Aurelio ang susi.');
      g.quests.start('isabel');
      return;
    }
    await d.say('isabel', ['Naririnig ko kayo sa baba minsan.', 'Hindi ako makakalabas dito.', 'May nakakakita ba ng totoong araw dito?'][Math.floor(Math.random() * 3)]);
  },

  async belen(d) {
    const g = this.game;
    const s = g.state;
    if (has(g, 'liham') && s.flags.belenReplied) {
      g.quests.advance('belen');
      g.social.rel('belen', 15);
      await d.say('elias', 'Yaya Belen... binasa ni Inday ang liham mo. Sabi niya, miss na miss ka niya.');
      await d.say('belen', 'Anak ko... Salamat, Elias. Salamat.');
      if (!g.inventory.has('access_card')) {
        // reward: hint toward the garden facility
      }
      return;
    }
    if (g.quests.active('belen') && s.flags.belenLetter && !s.flags.belenReplied) {
      await d.say('belen', 'Nabasa na ba niya? Ano ang sinabi niya?');
      return;
    }
    if (!g.quests.started('belen')) {
      await d.say('belen', 'May anak akong naiwan sa court. Si Inday. Hindi ko na siya nakikita nang apat na taon.');
      await d.say('belen', 'May liham akong dala. Pero bawal lumabas ang mga liham mula dito... maliban kung may dadalhin pabalik.');
      g.quests.start('belen');
      give(g, 'liham');
      s.flags.belenLetter = true;
      return;
    }
    await d.say('belen', ['Naglilinis ako dito nang limang taon.', 'May anak akong naiwan sa court.', 'Ingat ka sa mga salamin dito.'][Math.floor(Math.random() * 3)]);
  },

  async senora(d) {
    const g = this.game;
    await d.say('senora', ['Ang hardin namin, perpekto.', 'Bakit ka nandito?', 'Walang problema dito sa itaas.'][Math.floor(Math.random() * 3)]);
    if (!g.state.flags.gardenLore) {
      g.state.flags.gardenLore = true;
      await d.narrate('Sa likod ng ngiti niya, narinig mo ang mababang ugong... parang may malalim na bagay na humihinga sa ilalim ng hardin.');
    }
  },

  async senor(d) {
    const g = this.game;
    await d.say('senor', ['Ganda ng araw, di ba?', 'Ang mga bulaklak dito, totoo.', 'Huwag kang tumingin sa salamin nang matagal.'][Math.floor(Math.random() * 3)]);
    if (!g.state.notes.includes('garden')) {
      g.state.notes.push('garden');
      g.audio.play('paper', { volume: 0.6 });
      await d.note(NOTES.garden.title, NOTES.garden.body);
    }
  },

  async aurelio(d) {
    const g = this.game;
    const s = g.state;
    if (s.flags.ending) return;
    if (!g.quests.started('m8')) {
      await d.say('aurelio', 'Hindi pa panahon, Elias. Umakyat ka muna nang buo — hangga\'t hindi mo alam kung sino ang nasa dulo.');
      return;
    }
    await d.say('aurelio', 'Naabot mo rin ang tuktok, Elias. Nabalitaan ko ang lahat ng ginawa mo — bawat tulong, bawat pagtanggi.');
    g.audio.voice('don_offer').then((v) => {
      g.ui.subtitle('Don Aurelio', g.audio.lineText('don_offer'));
      v.finished.then(() => g.ui.clearSubtitle(g.audio.lineText('don_offer')));
    });
    await d.wait(7);
    g.audio.voice('question').then((v) => {
      g.ui.subtitle('Don Aurelio', g.audio.lineText('question'));
      v.finished.then(() => g.ui.clearSubtitle(g.audio.lineText('question')));
    });
    await d.wait(6);
    const canB = g.inventory.has('susi_ikot');
    const canC = g.state.flags.tape5 && g.state.flags.freqKnown && Object.keys(s.relationships).filter((k) => (s.relationships[k] || 0) >= 15).length >= 3;
    const options = [
      { label: 'Umupo. Tanggapin ang upuan.', hint: 'Para sa pamilya mo' },
      { label: 'Tumanggi. Hawakan ang pingga.', hint: canB ? 'May Susi ng Ikot ka' : 'Kailangan mo ng Susi ng Ikot', disabled: !canB },
      { label: 'Tumanggi. Buksan ang lahat ng radyo.', hint: canC ? '104.3 — lahat sabay-sabay' : 'Kailangan ang teyp 5, papel na 104.3, at tatlong kaibigan', disabled: !canC },
    ];
    const i = await d.choose(options, { speakerId: 'aurelio', prompt: 'Ang huling tanong' });
    if (i === 0) return g.playEnding('A');
    if (i === 1) return g.playEnding('B');
    if (i === 2) return g.playEnding('C');
    await d.say('aurelio', 'Isipin mong mabuti. Naghihintay ang upuan.');
  },

  async doktor(d) {
    const g = this.game;
    if (!g.state.notes.includes('almira')) {
      g.state.notes.push('almira');
      g.audio.play('paper', { volume: 0.6 });
      await d.note(NOTES.almira.title, NOTES.almira.body);
      g.social.log('Nabasa ang Protocol PANTAY ni Dr. Almira', 'warn');
      return;
    }
    await d.say('doktor', ['Huwag kang magtagal dito.', 'Ang protocol PANTAY, hindi para sa iyo.', 'Si Ramon? Nasa malalim.'][Math.floor(Math.random() * 3)]);
  },

  async teknisyan(d) {
    const g = this.game;
    await d.say('teknisyan', ['Nagugutom na naman ito.', 'Bawat rotation, may nawawala.', 'Hindi ko na sigurado kung tao pa ang pinakain natin.'][Math.floor(Math.random() * 3)]);
  },
};
