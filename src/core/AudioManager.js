// Web Audio engine: music crossfades, layered ambience, positional effects,
// filtered voice lines (PA / radio / cassette), ducking and muffling.
// All files are fetched during loading; decoding happens on demand.

import { clamp } from './util.js';

const BASE = './public/audio/';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.files = new Map(); // key -> ArrayBuffer
    this.decoded = new Map(); // key -> Promise<AudioBuffer>
    this.trims = new WeakMap();
    this.manifest = {};
    this.voices = {};
    this.script = { lines: [], profiles: {} };
    this.volumes = { master: 0.9, music: 0.7, narration: 1, sfx: 0.8, ambience: 0.8 };
    this.current = null; // music
    this.layers = new Map(); // ambience
    this.emitters = new Set();
    this.activeVoices = new Set();
    this.listener = { x: 0, y: 0 };
    this.log = []; // recent sound requests (useful for tests)
  }

  async loadManifests() {
    const json = async (path) => {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`${path}: ${res.status}`);
      return res.json();
    };
    const [manifest, voices, script] = await Promise.all([
      json(`${BASE}manifest.json`),
      json(`${BASE}narration/manifest.json`),
      json('./src/data/narration.json'),
    ]);
    this.manifest = manifest;
    this.voices = voices.lines;
    this.script = script;
    this.lineById = new Map(script.lines.map((l) => [l.id, l]));
  }

  async preload(onProgress) {
    const list = [
      ...Object.entries(this.manifest).map(([name, m]) => [name, `${BASE}${m.file}`]),
      ...Object.entries(this.voices).map(([id, v]) => [`voice:${id}`, `${BASE}narration/${v.file}`]),
    ];
    let done = 0;
    const queue = [...list];
    const worker = async () => {
      while (queue.length) {
        const [key, url] = queue.shift();
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error(res.status);
          this.files.set(key, await res.arrayBuffer());
        } catch (err) {
          console.warn(`Audio missing: ${url} (${err.message})`);
        }
        onProgress?.(++done / list.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  decode(key) {
    if (this.decoded.has(key)) return this.decoded.get(key);
    const data = this.files.get(key);
    if (!data) return Promise.resolve(null);
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const decoder = new Offline(2, 1, 32000);
    const promise = new Promise((resolve) => {
      decoder.decodeAudioData(data.slice(0), resolve, () => resolve(null));
    });
    this.decoded.set(key, promise);
    return promise;
  }

  /** Must be called from a user gesture (browser autoplay rules). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    const gain = (v = 1) => {
      const g = ctx.createGain();
      g.gain.value = v;
      return g;
    };
    this.master = gain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);

    this.muffleFilter = ctx.createBiquadFilter();
    this.muffleFilter.type = 'lowpass';
    this.muffleFilter.frequency.value = 20000;
    this.muffleFilter.connect(this.master);

    this.bus = {
      music: gain(),
      ambience: gain(),
      sfx: gain(),
      narration: gain(),
    };
    this.duckGain = gain();
    this.bus.music.connect(this.duckGain).connect(this.muffleFilter);
    this.bus.ambience.connect(this.muffleFilter);
    this.bus.sfx.connect(this.muffleFilter);
    this.bus.narration.connect(this.master);
    this.applyVolumes();
    for (const name of ['ui_click', 'ui_hover', 'step_concrete1', 'step_concrete2', 'step_concrete3']) this.decode(name);
  }

  get ready() {
    return !!this.ctx;
  }

  setVolumes(v) {
    Object.assign(this.volumes, v);
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.volumes.master, t, 0.05);
    for (const name of ['music', 'ambience', 'sfx', 'narration'])
      this.bus[name].gain.setTargetAtTime(this.volumes[name], t, 0.05);
  }

  muffle(amount) {
    if (!this.ctx) return;
    const freq = 20000 * Math.pow(0.04, clamp(amount, 0, 1));
    this.muffleFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.2);
  }

  duck(level) {
    if (!this.ctx) return;
    this.duckGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.25);
  }

  loopSource(buffer, meta) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    if (meta?.loop) {
      src.loopStart = meta.offset;
      src.loopEnd = meta.offset + meta.length;
    }
    return src;
  }

  /** Crossfade to a music track (or silence with null). */
  async music(name, fade = 2.5) {
    if (!this.ctx) {
      this.pendingMusic = name;
      return;
    }
    if (this.current?.name === name) return;
    const t = this.ctx.currentTime;
    const old = this.current;
    if (old?.gain) {
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0, t, fade / 3);
      old.src?.stop(t + fade * 1.5);
    }
    const slot = { name };
    this.current = slot;
    this.log.push(`music:${name}`);
    if (!name) return;
    const buffer = await this.decode(name);
    if (!buffer || this.current !== slot) return;
    const meta = this.manifest[name];
    slot.src = this.loopSource(buffer, meta);
    slot.gain = this.ctx.createGain();
    slot.gain.gain.value = 0;
    slot.src.connect(slot.gain).connect(this.bus.music);
    slot.src.start(0, meta?.offset || 0);
    slot.gain.gain.setTargetAtTime(1, this.ctx.currentTime, fade / 3);
  }

  /** Set target levels for looping ambience layers, e.g. {rain: 0.7, city: 0.2}. */
  ambience(levels, fade = 1.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [name, layer] of this.layers) {
      if (!(name in levels) || levels[name] <= 0) {
        layer.target = 0;
        layer.gain?.gain.setTargetAtTime(0, t, fade / 3);
        layer.stopAt = performance.now() + fade * 2000;
      }
    }
    for (const [name, level] of Object.entries(levels)) {
      if (level <= 0) continue;
      let layer = this.layers.get(name);
      if (!layer) {
        layer = { target: level };
        this.layers.set(name, layer);
        this.startLayer(name, layer, fade);
      } else {
        layer.stopAt = null;
        if (Math.abs(layer.target - level) > 0.01) {
          layer.target = level;
          layer.gain?.gain.setTargetAtTime(level, t, fade / 3);
        }
      }
    }
  }

  async startLayer(name, layer, fade) {
    const buffer = await this.decode(name);
    if (!buffer || this.layers.get(name) !== layer) return;
    const meta = this.manifest[name];
    layer.src = this.loopSource(buffer, meta);
    layer.gain = this.ctx.createGain();
    layer.gain.gain.value = 0;
    layer.src.connect(layer.gain).connect(this.bus.ambience);
    layer.src.start(0, meta?.offset || 0);
    layer.gain.gain.setTargetAtTime(layer.target, this.ctx.currentTime, fade / 3);
  }

  setListener(x, y) {
    this.listener.x = x;
    this.listener.y = y;
  }

  spatial(x, y, range = 16) {
    const dx = x - this.listener.x;
    const dy = y - this.listener.y;
    const dist = Math.hypot(dx, dy * 1.6);
    return { gain: clamp(1 - dist / range, 0, 1) ** 1.6, pan: clamp(dx / 10, -0.85, 0.85) };
  }

  /** One-shot sound effect. */
  async play(name, { volume = 1, pan = 0, rate = 1, bus = 'sfx', delay = 0 } = {}) {
    this.log.push(name);
    if (this.log.length > 200) this.log.shift();
    if (!this.ctx || volume <= 0.001) return null;
    const buffer = await this.decode(name);
    if (!buffer) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    let node = src.connect(g);
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      node = node.connect(p);
    }
    node.connect(this.bus[bus] || this.bus.sfx);
    src.start(this.ctx.currentTime + delay);
    return src;
  }

  /** Footstep for a surface, picking a random variant. */
  step(surface, volume = 0.3) {
    const sets = { concrete: 3, metal: 3, wood: 2, water: 2, polish: 2 };
    const key = sets[surface] ? surface : 'concrete';
    const n = 1 + Math.floor(Math.random() * sets[key]);
    this.play(`step_${key}${n}`, { volume, rate: 0.92 + Math.random() * 0.16 });
  }

  playAt(name, x, y, { volume = 1, range = 18, rate = 1 } = {}) {
    const s = this.spatial(x, y, range);
    if (s.gain <= 0.01) return;
    this.play(name, { volume: volume * s.gain, pan: s.pan, rate });
  }

  /** Looping positional source (radios, buzzing lamps). */
  emitter(name, x, y, { volume = 1, range = 10, bus = 'sfx' } = {}) {
    const em = { name, x, y, volume, range, enabled: true, bus };
    this.emitters.add(em);
    em.stop = () => {
      this.emitters.delete(em);
      em.src?.stop();
    };
    return em;
  }

  updateEmitters() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const em of this.emitters) {
      const s = em.enabled ? this.spatial(em.x, em.y, em.range) : { gain: 0, pan: 0 };
      if (s.gain <= 0.01) {
        if (em.src) {
          em.gain.gain.setTargetAtTime(0, t, 0.2);
          const src = em.src;
          em.src = null;
          src.stop(t + 0.8);
        }
        continue;
      }
      if (!em.src && !em.starting) {
        em.starting = true;
        this.decode(em.name).then((buffer) => {
          em.starting = false;
          if (!buffer || !this.emitters.has(em)) return;
          const meta = this.manifest[em.name];
          em.src = this.loopSource(buffer, meta);
          em.gain = this.ctx.createGain();
          em.gain.gain.value = 0;
          em.pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
          if (em.pan) em.src.connect(em.gain).connect(em.pan).connect(this.bus[em.bus]);
          else em.src.connect(em.gain).connect(this.bus[em.bus]);
          em.src.start(0, meta?.offset || 0);
        });
      }
      if (em.gain) {
        em.gain.gain.setTargetAtTime(s.gain * em.volume, t, 0.15);
        em.pan?.pan.setTargetAtTime(s.pan, t, 0.15);
      }
    }
  }

  trimOf(buffer) {
    let trim = this.trims.get(buffer);
    if (trim) return trim;
    const data = buffer.getChannelData(0);
    const sr = buffer.sampleRate;
    let first = 0;
    let last = data.length - 1;
    while (first < data.length && Math.abs(data[first]) < 0.008) first++;
    while (last > first && Math.abs(data[last]) < 0.008) last--;
    const start = Math.max(0, first / sr - 0.06);
    const end = Math.min(buffer.duration, last / sr + 0.22);
    trim = { start, duration: Math.max(0.2, end - start) };
    this.trims.set(buffer, trim);
    return trim;
  }

  voiceChain(fx, input) {
    const ctx = this.ctx;
    const out = ctx.createGain();
    const filter = (type, freq, q = 0.7) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      return f;
    };
    const shaper = (amount) => {
      const ws = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) {
        const x = (i / 1023) * 2 - 1;
        curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
      }
      ws.curve = curve;
      return ws;
    };
    const echo = (node, time, feedback, wet, cutoff = 3000) => {
      const delay = ctx.createDelay(1.5);
      delay.delayTime.value = time;
      const fb = ctx.createGain();
      fb.gain.value = feedback;
      const lp = filter('lowpass', cutoff);
      const wg = ctx.createGain();
      wg.gain.value = wet;
      node.connect(delay);
      delay.connect(lp).connect(fb).connect(delay);
      lp.connect(wg).connect(out);
    };
    switch (fx) {
      case 'pa': {
        const n = input.connect(filter('highpass', 380)).connect(filter('lowpass', 2900)).connect(shaper(2.6));
        n.connect(out);
        echo(n, 0.19, 0.28, 0.38);
        break;
      }
      case 'radio': {
        const n = input.connect(filter('highpass', 520)).connect(filter('lowpass', 2600)).connect(shaper(3.5));
        n.connect(out);
        break;
      }
      case 'tape': {
        input.connect(filter('highpass', 140)).connect(filter('lowpass', 3800)).connect(shaper(1.6)).connect(out);
        break;
      }
      case 'whisper': {
        const n = input.connect(filter('highpass', 200));
        n.connect(out);
        echo(n, 0.11, 0.35, 0.45, 2500);
        break;
      }
      case 'echo': {
        const n = input.connect(filter('lowpass', 2400));
        n.connect(out);
        echo(n, 0.34, 0.5, 0.6, 1800);
        break;
      }
      case 'street': {
        input.connect(out);
        echo(input, 0.16, 0.22, 0.3, 2500);
        break;
      }
      default:
        input.connect(out);
    }
    return out;
  }

  lineText(id) {
    return this.lineById?.get(id)?.text || '';
  }

  lineInfo(id) {
    return this.lineById?.get(id);
  }

  /** Estimated spoken duration of a line in seconds. */
  estimate(id) {
    const v = this.voices[id];
    if (v?.duration) return Math.max(1, v.duration - 0.9);
    return Math.max(2, this.lineText(id).length / 14);
  }

  /**
   * Play a narration line. Returns {duration, stop, finished}.
   * Works (silently, with the right timing) even if audio is unavailable.
   */
  async voice(id, { volume = 1, pan = 0 } = {}) {
    this.log.push(`voice:${id}`);
    const line = this.lineById?.get(id);
    const fallback = () => {
      const duration = this.estimate(id);
      return { duration, stop() {}, finished: new Promise((r) => setTimeout(r, duration * 1000)) };
    };
    if (!this.ctx) return fallback();
    const buffer = await this.decode(`voice:${id}`);
    if (!buffer) return fallback();
    const { start, duration } = this.trimOf(buffer);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    const chain = this.voiceChain(line?.fx, src);
    let node = chain.connect(g);
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      node = node.connect(p);
    }
    node.connect(this.bus.narration);
    let hiss = null;
    if (line?.fx === 'radio' || line?.fx === 'tape') {
      const st = await this.decode('static');
      if (st) {
        hiss = this.loopSource(st, this.manifest.static);
        const hg = this.ctx.createGain();
        hg.gain.value = line.fx === 'radio' ? 0.22 : 0.08;
        hiss.connect(hg).connect(this.bus.narration);
        hiss.start(0, this.manifest.static.offset);
        hiss.stop(this.ctx.currentTime + duration + 0.3);
      }
      if (line.fx === 'tape') {
        const lfo = this.ctx.createOscillator();
        const depth = this.ctx.createGain();
        lfo.frequency.value = 0.9;
        depth.gain.value = 14;
        lfo.connect(depth).connect(src.detune);
        lfo.start();
        lfo.stop(this.ctx.currentTime + duration + 0.5);
      }
    }
    this.duck(0.45);
    let resolve;
    const finished = new Promise((r) => (resolve = r));
    const handle = {
      duration,
      finished,
      stop: () => {
        try {
          src.stop();
          hiss?.stop();
        } catch {
          /* already stopped */
        }
      },
    };
    src.onended = () => {
      this.activeVoices.delete(handle);
      if (!this.activeVoices.size) this.duck(1);
      resolve();
    };
    this.activeVoices.add(handle);
    src.start(0, start, duration);
    return handle;
  }

  stopVoices() {
    for (const v of this.activeVoices) v.stop();
    this.activeVoices.clear();
    this.duck(1);
  }

  stopAllWorld() {
    this.stopVoices();
    for (const em of [...this.emitters]) em.stop();
    this.ambience({}, 0.5);
    this.muffle(0);
  }

  suspend() {
    this.ctx?.suspend();
  }

  resume() {
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  update() {
    if (!this.ctx) return;
    if (this.pendingMusic !== undefined) {
      const m = this.pendingMusic;
      this.pendingMusic = undefined;
      this.music(m);
    }
    this.updateEmitters();
    const now = performance.now();
    for (const [name, layer] of this.layers) {
      if (layer.stopAt && now > layer.stopAt) {
        layer.src?.stop();
        this.layers.delete(name);
      }
    }
    // keep memory bounded: forget decoded music that isn't playing
    for (const key of this.decoded.keys()) {
      const meta = this.manifest[key];
      if (meta?.file?.startsWith('music/') && key !== this.current?.name && this.decoded.size > 70) this.decoded.delete(key);
    }
  }
}
