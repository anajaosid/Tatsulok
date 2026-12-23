// Keeps the world, camera, music and ambience in sync with where the player is.

const LEVEL_MUSIC = { under: 'underground', ibaba: 'ibaba', gitna: 'gitna', lab: 'underground', tuktok: 'tuktok', apex: 'hollow' };
const LEVEL_LABEL = { under: 'ILALIM', ibaba: 'IBABA', gitna: 'GITNA', lab: 'PASILIDAD', tuktok: 'TUKTOK', apex: 'TUGATOG' };

export class SceneManager {
  constructor(game) {
    this.game = game;
    this.current = null;
    this.currentLevel = null;
    this.entered = new Set();
    this.appliedFrame = null;
    this.ambienceKey = '';
  }

  reset() {
    this.current = null;
    this.currentLevel = null;
    this.entered.clear();
    this.appliedFrame = null;
    this.ambienceKey = '';
    this.update(0.016, true);
  }

  levelFor(y) {
    if (y < -2) return 'under';
    if (y < 26) return 'ibaba';
    if (y < 40) return 'gitna';
    if (y < 56) return 'lab';
    if (y < 75) return 'tuktok';
    return 'apex';
  }

  groupsFor(y) {
    const names =
      y < -2 ? ['under', 'ibaba', 'stairs']
      : y < 15 ? ['ibaba', 'stairs']
      : y < 40 ? ['gitna', 'stairs']
      : y < 55 ? ['lab', 'stairs']
      : y < 75 ? ['tuktok', 'stairs']
      : ['apex', 'stairs', 'tuktok'];
    return names.filter((n) => this.game.world.groups.has(n));
  }

  update(dt, snap = false) {
    const g = this.game;
    const p = g.player.pos;
    const area = g.world.areaAt(p.x, p.y, p.z);
    g.areaName = area ? area.name : '';
    g.world.setActiveGroups(this.groupsFor(p.y));

    const level = this.levelFor(p.y);
    if (level !== this.currentLevel) {
      this.currentLevel = level;
      this.onLevel(level, snap);
    }

    if (area !== this.current) {
      this.current = area;
      if (area) this.onArea(area, snap);
    }

    const frameKey = area?.cam ? area.id : null;
    if (frameKey !== this.appliedFrame) {
      this.appliedFrame = frameKey;
      g.camera.setFrame(area?.cam || {});
    }
  }

  onLevel(level, snap) {
    const g = this.game;
    if (g.mode !== 'playing') return;
    const music = LEVEL_MUSIC[level];
    if (music) g.audio.music(music, snap ? 0.1 : 3);
    if (level === 'gitna' && !g.state.flags.gitnaSeen) {
      g.state.flags.gitnaSeen = true;
      g.ui.titleCard('GITNA', 'Ang mga nagsisikap', 4);
      if (!g.quests.started('m4')) g.quests.start('m4');
    }
    if (level === 'tuktok' && !g.state.flags.tuktokSeen) {
      g.state.flags.tuktokSeen = true;
      g.ui.titleCard('TUKTOK', 'Ang mga nasa itaas', 4);
    }
    if (level === 'under' && !g.state.flags.underSeen) {
      g.state.flags.underSeen = true;
      g.audio.play('whisper', { volume: 0.4 });
      const text = g.audio.lineText('echo_1');
      g.ui.subtitle('???', text);
      g.audio.voice('echo_1').then((v) => v.finished.then(() => g.ui.clearSubtitle(text)));
    }
    if (level === 'apex' && !g.state.flags.apexSeen) {
      g.state.flags.apexSeen = true;
      g.ui.titleCard('TUGATOG', 'Ang dulo ng tatsulok', 4);
    }
  }

  onArea(area, snap) {
    const g = this.game;
    if (g.mode !== 'playing') return;
    g.areaName = area.name;
    if (!area.interior && !g.state.discovered.includes(area.id)) {
      g.state.discovered.push(area.id);
      g.ui.titleCard(area.name, LEVEL_LABEL[area.level] || '', 3);
    }
    const key = ambienceKey(area);
    if (key !== this.ambienceKey) {
      this.ambienceKey = key;
      g.audio.ambience(ambienceFor(area), snap ? 0.2 : 2.5);
    }
  }
}

function ambienceKey(area) {
  return `${area?.level}:${area?.interior ? 'in' : 'out'}:${area?.id || '-'}`;
}

function ambienceFor(area) {
  const id = area?.id || '';
  if (area?.level === 'under' || area?.level === 'lab') return { drips: 0.5, rumble: 0.35, rain: 0 };
  if (area?.level === 'apex') return { garden: 0.35, wind: 0.4, crowd: 0, rain: 0 };
  if (area?.level === 'tuktok') return { garden: 0.5, wind: 0.25, crowd: 0.1, rain: 0 };
  if (area?.level === 'gitna') {
    if (area.interior) return { office: 0.5, crowd: 0.2, rain: 0.05, wind: 0.1 };
    return { crowd: 0.4, city: 0.3, rain: 0.1, wind: 0.2 };
  }
  // ibaba and defaults
  if (area?.interior) return { rain: 0.12, wind: 0.1, city: 0.2, drips: 0.15 };
  if (id === 'bitak') return { rain: 0.2, wind: 0.3, garden: 0.2 };
  return { rain: 0.55, wind: 0.3, city: 0.3, crowd: 0.12 };
}
