// Social gravity: money, debts, obligations, relationships, reputation and
// political standing. The heavier it gets, the harder it is to climb.

import { clamp, formatMoney } from '../core/util.js';

export const NPC_NAMES = {
  nanay: 'Nanay', bea: 'Bea', nena: 'Aling Nena', kulas: 'Mang Kulas', luz: 'Kapitana Luz', boyet: 'Boyet', sebo: 'Lolo Sebo',
  pacing: 'Lola Pacing', dodong: 'Guwardiya Dodong', labandera: 'Aling Cora', tambay: 'Mang Tonyo', nanay2: 'Aling Liza', isko: 'Mang Isko',
  salcedo: 'G. Salcedo', rina: 'Rina', marco: 'Marco', dizon: "Ma'am Dizon", ong: 'Gng. Ong', joy: 'Ate Joy', opisyal: 'G. Bautista',
  isabel: 'Isabel', belen: 'Yaya Belen', hardinero: 'Hardinero', doktor: 'Dr. Almira', aurelio: 'Don Aurelio', tatay: 'Tatay',
};

export const RENT = 800;

export class SocialGravity {
  constructor(game) {
    this.game = game;
  }

  get s() {
    return this.game.state;
  }

  log(text, kind = 'info') {
    this.s.log.push({ day: this.s.day, text, kind });
    if (this.s.log.length > 80) this.s.log.shift();
  }

  decide(text) {
    this.s.decisions.push({ day: this.s.day, text });
    this.log(text, 'decision');
  }

  money(delta, reason, { silent = false } = {}) {
    if (!delta) return;
    this.s.money = Math.max(0, Math.round(this.s.money + delta));
    if (!silent) {
      this.game.audio.play('coin', { volume: 0.5 });
      this.game.toast(`${delta > 0 ? '+' : '−'}${formatMoney(Math.abs(delta))}${reason ? ` · ${reason}` : ''}`, { kind: delta > 0 ? 'good' : 'bad' });
    }
    if (reason) this.log(`${reason}: ${delta > 0 ? '+' : '−'}${formatMoney(Math.abs(delta))}`, 'money');
  }

  canPay(amount) {
    return this.s.money >= amount;
  }

  pay(amount, reason) {
    if (!this.canPay(amount)) return false;
    this.money(-amount, reason);
    return true;
  }

  rel(id, delta) {
    const value = clamp((this.s.relationships[id] || 0) + delta, -100, 100);
    this.s.relationships[id] = value;
    if (Math.abs(delta) >= 4) {
      const name = NPC_NAMES[id] || id;
      this.game.toast(delta > 0 ? `▲ Tumibay ang tiwala ni ${name}` : `▼ Nabawasan ang tiwala ni ${name}`, { kind: delta > 0 ? 'good' : 'bad' });
    }
  }

  relOf(id) {
    return this.s.relationships[id] || 0;
  }

  reputation(delta, reason) {
    this.s.reputation = clamp(this.s.reputation + delta, -100, 100);
    if (Math.abs(delta) >= 3)
      this.game.toast(delta > 0 ? '▲ Gumanda ang tingin sa iyo ng komunidad' : '▼ Pumangit ang tingin sa iyo ng komunidad', { kind: delta > 0 ? 'good' : 'bad' });
    if (reason) this.log(reason, delta > 0 ? 'good' : 'bad');
  }

  standing(delta, reason) {
    this.s.standing = clamp(this.s.standing + delta, -100, 100);
    if (Math.abs(delta) >= 3)
      this.game.toast(delta > 0 ? '▲ Umangat ang antas mo sa mga tanggapan' : '▼ Bumaba ang antas mo sa mga tanggapan', { kind: delta > 0 ? 'good' : 'bad' });
    if (reason) this.log(reason, delta > 0 ? 'good' : 'bad');
  }

  helped(id) {
    if (!this.s.helped.includes(id)) this.s.helped.push(id);
  }

  restrict(key, value, reason) {
    if (key === 'revoked') this.s.restrictions.revoked.push(value);
    else this.s.restrictions[key] = value;
    if (reason) {
      this.game.toast(reason, { kind: 'bad' });
      this.log(reason, 'bad');
    }
  }

  /* obligations: rent, medicine, debts, promises */
  owe({ id, label, amount, due, to = null, kind = 'bill' }) {
    if (this.s.obligations.some((o) => o.id === id)) return;
    this.s.obligations.push({ id, label, amount, due, to, kind });
    this.game.toast(`Bagong obligasyon: ${label} — ${formatMoney(amount)} (Araw ${due})`, { kind: 'warn' });
    this.log(`Obligasyon: ${label} (${formatMoney(amount)}), hanggang Araw ${due}`, 'warn');
  }

  obligation(id) {
    return this.s.obligations.find((o) => o.id === id) || null;
  }

  settle(id) {
    const o = this.obligation(id);
    if (!o || !this.pay(o.amount, o.label)) return false;
    this.s.obligations = this.s.obligations.filter((x) => x !== o);
    if (o.to) this.rel(o.to, 6);
    return true;
  }

  forgive(id) {
    this.s.obligations = this.s.obligations.filter((o) => o.id !== id);
  }

  /** Prices bend with reputation: neighbours look after their own. */
  price(base) {
    const rep = this.s.reputation;
    if (rep >= 25) return Math.round(base * 0.85);
    if (rep <= -20) return Math.round(base * 1.25);
    return base;
  }

  /** Human readable list of what is pulling the player down. */
  burdens() {
    const out = [];
    const s = this.s;
    let owed = 0;
    for (const o of s.obligations) {
      const overdue = s.day > o.due;
      owed += o.amount;
      if (overdue) out.push({ label: `Lampas na: ${o.label}`, value: 0.18 });
    }
    if (owed > 0) out.push({ label: `Mga babayarin (${formatMoney(owed)})`, value: Math.min(0.3, owed / 4000) });
    if (s.restrictions.blacklist) out.push({ label: 'Nasa blacklist ng mga tanggapan', value: 0.25 });
    if (s.standing < -10) out.push({ label: 'Mababang antas sa mga opisyal', value: Math.min(0.2, -s.standing / 250) });
    if (s.reputation < -20) out.push({ label: 'Iniiwasan ng komunidad', value: 0.12 });
    if (s.flags.nanaySick) out.push({ label: 'May sakit si Nanay', value: 0.1 });
    if (s.flags.fired) out.push({ label: 'Nawalan ng trabaho', value: 0.1 });
    if (s.flags.evicted) out.push({ label: 'Walang sariling tirahan', value: 0.15 });
    return out;
  }

  weight() {
    return clamp(this.burdens().reduce((a, b) => a + b.value, 0), 0, 1);
  }

  /** Called when the player sleeps: a new day with its consequences. */
  endDay() {
    const s = this.s;
    s.day += 1;
    const news = [];
    for (const o of [...s.obligations]) {
      if (s.day <= o.due) continue;
      if (o.id === 'upa') {
        if (s.day >= o.due + 2 && !s.flags.evicted) {
          s.flags.evicted = true;
          s.housing = 'barangay';
          s.hunger = Math.min(100, s.hunger + 6);
          news.push('Hindi nabayaran ang upa. Pinaalis ang pamilya. Sa Barangay Hall muna sila matutulog.');
        } else if (!s.flags.evicted) news.push('Lampas na ang upa. Sabi ng may-ari, dalawang araw na lang.');
      } else if (o.id.startsWith('gamot')) {
        s.flags.nanaySick = true;
        s.flags.missedMeds = (s.flags.missedMeds || 0) + 1;
        this.forgive(o.id);
        s.hunger = Math.min(100, s.hunger + 3);
        news.push('Lumala ang ubo ni Nanay. Hindi siya nakabili ng gamot.');
      } else if (o.id === 'kuryente') {
        this.forgive(o.id);
        s.flags.noPower = true;
        news.push('Naputulan kayo ng kuryente. Kandila muna.');
      }
    }
    if (s.job === 'sandigan' && s.flags.hired) {
      const pay = s.flags.promoted ? 650 : 350;
      this.money(pay, 'Sahod');
      news.push(`Sahod sa Montemayor Holdings: ${formatMoney(pay)}${s.flags.promoted ? '' : ' (may kaltas na “processing fee”)'}.`);
    }
    if (s.day % 3 === 1 && !this.obligation(`gamot${s.day}`)) this.owe({ id: `gamot${s.day}`, label: 'Gamot ni Nanay', amount: 90, due: s.day + 1, to: 'nanay' });
    if (s.day % 5 === 3 && !this.obligation('upa') && s.housing === 'bahay') this.owe({ id: 'upa', label: 'Upa ng bahay', amount: RENT, due: s.day + 2 });
    if (s.day === 4 && !this.obligation('kuryente') && !s.flags.noPower) this.owe({ id: 'kuryente', label: 'Kuryente', amount: 180, due: s.day + 2 });
    for (const n of news) this.log(n, 'warn');
    return news;
  }
}
