// Small math / timing helpers shared across the game.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const deg = (d) => (d * Math.PI) / 180;

export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];

/** Game-time scheduler: waits and tweens that pause with the game and can be cancelled. */
export class Scheduler {
  constructor() {
    this.tasks = [];
  }

  wait(seconds) {
    return new Promise((resolve) => {
      this.tasks.push({ t: 0, dur: seconds, resolve });
    });
  }

  /** Calls fn(k) with k going 0..1 over `seconds`. */
  tween(seconds, fn, ease = easeInOut) {
    return new Promise((resolve) => {
      fn(ease(0));
      this.tasks.push({ t: 0, dur: Math.max(seconds, 0.0001), fn, ease, resolve });
    });
  }

  /** Resolves once predicate() is true (checked every update). */
  until(predicate) {
    return new Promise((resolve) => {
      this.tasks.push({ t: 0, dur: Infinity, predicate, resolve });
    });
  }

  update(dt) {
    if (!this.tasks.length) return;
    const done = [];
    const list = this.tasks;
    this.tasks = [];
    for (const task of list) {
      task.t += dt;
      if (task.predicate) {
        if (task.predicate()) done.push(task);
        else this.tasks.push(task);
        continue;
      }
      const k = Math.min(1, task.t / task.dur);
      if (task.fn) task.fn(task.ease(k));
      if (k >= 1) done.push(task);
      else this.tasks.push(task);
    }
    for (const task of done) task.resolve();
  }

  reset() {
    this.tasks = [];
  }
}

export function formatMoney(v) {
  return `₱${Math.round(v).toLocaleString('en-PH')}`;
}
