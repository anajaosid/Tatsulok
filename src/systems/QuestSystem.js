import { QUESTS } from '../data/quests.js';

export class QuestSystem {
  constructor(game) {
    this.game = game;
  }

  get q() {
    return this.game.state.quests;
  }

  started(id) {
    return !!this.q[id];
  }

  stage(id) {
    return this.q[id] && !this.q[id].done ? this.q[id].stage : -1;
  }

  is(id, stage) {
    return this.stage(id) === stage;
  }

  active(id) {
    return !!this.q[id] && !this.q[id].done;
  }

  done(id) {
    return !!this.q[id]?.done;
  }

  start(id, stage = 0) {
    if (this.q[id]) return;
    const def = QUESTS[id];
    this.q[id] = { stage, done: false };
    this.game.audio.play('bell_small', { volume: 0.45 });
    this.game.ui.questBanner(def.main ? 'Bagong Pangunahing Layunin' : 'Bagong Gawain', def.title);
    if (def.main || !this.game.state.tracked) this.game.state.tracked = id;
    this.game.autosaveSoon();
  }

  advance(id, stage) {
    const quest = this.q[id];
    if (!quest || quest.done) return;
    quest.stage = stage ?? quest.stage + 1;
    this.game.audio.play('toast', { volume: 0.4 });
    this.game.toast(`Layunin: ${QUESTS[id].stages[quest.stage]?.text || ''}`, { kind: 'quest' });
    if (QUESTS[id].main) this.game.state.tracked = id;
    this.game.autosaveSoon();
  }

  complete(id, { failed = false } = {}) {
    const def = QUESTS[id];
    if (!this.q[id]) this.q[id] = { stage: 0, done: false };
    if (this.q[id].done) return;
    this.q[id].done = true;
    this.q[id].failed = failed;
    this.game.audio.play(failed ? 'fail' : 'success', { volume: 0.45 });
    this.game.ui.questBanner(failed ? 'Nabigong Gawain' : 'Natapos', def.title);
    this.game.social.log(`${failed ? 'Nabigo' : 'Natapos'}: ${def.title}`, failed ? 'bad' : 'good');
    if (this.game.state.tracked === id) this.game.state.tracked = this.nextTracked();
    this.game.autosaveSoon();
  }

  nextTracked() {
    const ids = Object.keys(this.q).filter((id) => !this.q[id].done);
    return ids.find((id) => QUESTS[id].main) || ids[0] || null;
  }

  tracked() {
    let id = this.game.state.tracked;
    if (!id || !this.active(id)) id = this.nextTracked();
    if (!id) return null;
    const def = QUESTS[id];
    const stage = def.stages[Math.min(this.q[id].stage, def.stages.length - 1)];
    return { id, title: def.title, main: def.main, ...stage };
  }

  list() {
    return Object.entries(this.q).map(([id, s]) => {
      const def = QUESTS[id];
      return { id, ...def, done: s.done, failed: s.failed, stage: s.stage, text: def.stages[Math.min(s.stage, def.stages.length - 1)].text };
    });
  }
}
