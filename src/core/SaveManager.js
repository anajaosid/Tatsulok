// Local, versioned saving. No server involved: everything lives in localStorage.
// Corrupted or incompatible data is preserved under a backup key and reported.

export const SAVE_VERSION = 1;
const PREFIX = 'tatsulok.v1.';
export const SLOTS = ['auto', '1', '2', '3'];

class MemoryStore {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

function pickStore() {
  try {
    const s = window.localStorage;
    const probe = `${PREFIX}probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return new MemoryStore();
  }
}

const REQUIRED_STATE = ['day', 'money', 'flags', 'quests', 'inventory', 'position', 'relationships'];

export function validateSave(data) {
  if (!data || typeof data !== 'object') return 'Walang laman ang save.';
  if (data.app !== 'TATSULOK') return 'Hindi ito save ng TATSULOK.';
  if (!Number.isInteger(data.version) || data.version < 1) return 'Walang bersiyon ang save.';
  if (data.version > SAVE_VERSION) return 'Gawa ang save sa mas bagong bersiyon ng laro.';
  const s = data.state;
  if (!s || typeof s !== 'object') return 'Sira ang nilalaman ng save.';
  for (const key of REQUIRED_STATE) if (!(key in s)) return `Kulang ang datos sa save (${key}).`;
  if (typeof s.money !== 'number' || Number.isNaN(s.money)) return 'Sira ang halaga ng pera sa save.';
  if (!s.position || typeof s.position.x !== 'number') return 'Sira ang posisyon sa save.';
  return null;
}

// Future format changes are migrated step by step here.
const MIGRATIONS = {};

export class SaveManager {
  constructor() {
    this.store = pickStore();
    this.persistent = !(this.store instanceof MemoryStore);
    this.lastError = null;
  }

  key(slot) {
    return `${PREFIX}slot.${slot}`;
  }

  save(slot, state, summary) {
    const data = { app: 'TATSULOK', version: SAVE_VERSION, savedAt: Date.now(), summary, state };
    try {
      this.store.setItem(this.key(slot), JSON.stringify(data));
      this.lastError = null;
      return true;
    } catch (err) {
      this.lastError = `Hindi na-save: ${err.message}`;
      return false;
    }
  }

  /** Returns {ok, data} or {ok:false, error}. Never throws. */
  load(slot) {
    const raw = this.store.getItem(this.key(slot));
    if (raw === null) return { ok: false, empty: true, error: 'Walang save sa puwestong ito.' };
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return this.quarantine(slot, raw, 'Sira (corrupted) ang save file.');
    }
    while (data && data.version < SAVE_VERSION && MIGRATIONS[data.version]) data = MIGRATIONS[data.version](data);
    const problem = validateSave(data);
    if (problem) return this.quarantine(slot, raw, problem);
    return { ok: true, data };
  }

  quarantine(slot, raw, error) {
    try {
      this.store.setItem(`${PREFIX}corrupt.${slot}`, raw);
      this.store.removeItem(this.key(slot));
    } catch {
      /* storage full: keep going */
    }
    return { ok: false, corrupted: true, error: `${error} Itinabi ang kopya nito; magsimula o mag-load ng iba.` };
  }

  list() {
    return SLOTS.map((slot) => {
      const raw = this.store.getItem(this.key(slot));
      if (raw === null) return { slot, empty: true };
      try {
        const data = JSON.parse(raw);
        const problem = validateSave(data);
        if (problem) return { slot, empty: false, broken: true, error: problem };
        return { slot, empty: false, savedAt: data.savedAt, summary: data.summary };
      } catch {
        return { slot, empty: false, broken: true, error: 'Sira ang save.' };
      }
    });
  }

  latestSlot() {
    const valid = this.list().filter((s) => !s.empty && !s.broken);
    valid.sort((a, b) => b.savedAt - a.savedAt);
    return valid.length ? valid[0].slot : null;
  }

  hasAnything() {
    return this.list().some((s) => !s.empty);
  }

  remove(slot) {
    this.store.removeItem(this.key(slot));
  }

  resetProgress() {
    for (const slot of SLOTS) this.remove(slot);
    this.store.removeItem(`${PREFIX}endings`);
  }

  loadSettings(defaults) {
    try {
      const raw = this.store.getItem(`${PREFIX}settings`);
      if (!raw) return structuredClone(defaults);
      const parsed = JSON.parse(raw);
      return { ...structuredClone(defaults), ...parsed };
    } catch {
      return structuredClone(defaults);
    }
  }

  saveSettings(settings) {
    try {
      this.store.setItem(`${PREFIX}settings`, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }

  recordEnding(id) {
    const seen = this.endingsSeen();
    if (!seen.includes(id)) seen.push(id);
    try {
      this.store.setItem(`${PREFIX}endings`, JSON.stringify(seen));
    } catch {
      /* ignore */
    }
  }

  endingsSeen() {
    try {
      const v = JSON.parse(this.store.getItem(`${PREFIX}endings`) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
}
