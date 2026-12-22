// The complete, serialisable game state. Everything a save needs lives here.

export function freshState() {
  return {
    day: 1,
    money: 120,
    stats: { health: 100, stamina: 100, battery: 100 },
    flags: {},
    quests: {},
    tracked: null,
    inventory: {},
    relationships: {},
    standing: 0,
    reputation: 0,
    job: null,
    housing: 'bahay',
    obligations: [],
    restrictions: { blacklist: false, revoked: [], altered: false },
    hunger: 40,
    position: { x: -16.8, y: 0, z: -4 },
    modules: {},
    discovered: [],
    notes: [],
    decisions: [],
    helped: [],
    log: [],
    deaths: 0,
    playTime: 0,
  };
}

/** Fill in anything missing from older or partial saves. */
export function normalizeState(raw) {
  const base = freshState();
  const out = { ...base, ...raw };
  out.stats = { ...base.stats, ...(raw.stats || {}) };
  out.restrictions = { ...base.restrictions, ...(raw.restrictions || {}) };
  for (const key of ['flags', 'quests', 'inventory', 'relationships', 'modules']) out[key] = { ...(raw[key] || {}) };
  for (const key of ['obligations', 'discovered', 'notes', 'decisions', 'helped', 'log']) out[key] = Array.isArray(raw[key]) ? [...raw[key]] : [];
  return out;
}
