// The heart of TATSULOK: owns every system and runs the frame loop.

import * as THREE from 'three';
import { PixelRenderer } from './PixelRenderer.js';
import { CameraController } from './CameraController.js';
import { InputManager } from './InputManager.js';
import { AudioManager } from './AudioManager.js';
import { SaveManager } from './SaveManager.js';
import { Scheduler, clamp, damp } from './util.js';
import { freshState, normalizeState } from './state.js';
import { SceneManager } from './SceneManager.js';
import { World } from '../world/World.js';
import { Environment } from '../world/Environment.js';
import { buildDistricts } from '../world/districts/index.js';
import { signTexture } from '../world/kit/textures.js';
import { Player } from '../player/Player.js';
import { NPCManager } from '../entities/NPC.js';
import { NPC_DEFS } from '../data/npcs.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { SocialGravity } from '../systems/SocialGravity.js';
import { HungerSystem } from '../systems/HungerSystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { StealthSystem } from '../systems/StealthSystem.js';
import { SurvivalSystem } from '../systems/SurvivalSystem.js';
import { Story } from '../story/Story.js';
import { Diorama } from '../cinematics/Diorama.js';
import { playIntro } from '../cinematics/Intro.js';
import { DeathSequence } from '../cinematics/DeathSequence.js';
import { UI } from '../UI/UI.js';
import { TouchControls } from '../UI/touch.js';
import { titleScreen, pauseScreen, loadingScreen, endingScreen } from '../UI/menus.js';
import { inventoryScreen, journalScreen, mapScreen } from '../UI/panels.js';

export const DEFAULT_SETTINGS = {
  quality: null,
  resScale: 1,
  outline: true,
  volumes: { master: 0.9, music: 0.65, sfx: 0.8, ambience: 0.75, narration: 1 },
  subtitles: true,
  textSpeed: 'normal',
  shake: true,
  reducedMotion: false,
  textScale: 1,
  bindings: null,
};

export class Game {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.renderer = new PixelRenderer(canvas);
    this.camera = new CameraController();
    this.input = new InputManager();
    this.audio = new AudioManager();
    this.save = new SaveManager();
    this.scheduler = new Scheduler();
    this.settings = this.save.loadSettings(DEFAULT_SETTINGS);
    this.settings.volumes = { ...DEFAULT_SETTINGS.volumes, ...this.settings.volumes };
    if (!this.settings.quality) this.settings.quality = this.renderer.detectSoftware() ? 'low' : 'medium';
    this.state = freshState();
    this.session = 0;
    this.time = 0;
    this.mode = 'loading';
    this.director = null;
    this.effects = { fade: 1, distortion: 0, staticAmt: 0, danger: 0, desat: 0, flash: 0, letterbox: 0 };
    this.flashColor = new THREE.Color(1, 1, 1);
    this.pulses = [];
    this.writings = [];
    this.areaName = '';
    this.autosaveTimer = 0;
    this.ui = new UI(this, uiRoot);
    this.touch = new TouchControls(this, uiRoot);
    this.errors = [];
  }

  /* ------------------------------ setup ----------------------------- */

  async init() {
    this.applySettings({}, { save: false });
    const loading = loadingScreen();
    this.ui.open(loading);
    loading.progress(0.02, 'Inihahanda ang mga titik…');
    await Promise.all([document.fonts.load('16px Silkscreen'), document.fonts.load('16px "Pixelify Sans"')]).catch(() => {});

    loading.progress(0.08, 'Kinukuha ang mga tunog…');
    try {
      await this.audio.loadManifests();
      await this.audio.preload((k) => loading.progress(0.08 + k * 0.62, 'Kinukuha ang mga tunog…'));
    } catch (err) {
      console.warn('Audio unavailable:', err);
    }
    this.audio.setVolumes(this.settings.volumes);

    loading.progress(0.74, 'Itinatayo ang tatsulok…');
    await nextFrame();
    this.scene = new THREE.Scene();
    this.world = new World(this.scene, this);
    this.inventory = new InventorySystem(this);
    this.social = new SocialGravity(this);
    this.hunger = new HungerSystem(this);
    this.quests = new QuestSystem(this);
    this.dialogue = new DialogueSystem(this);
    buildDistricts(this.world);
    this.world.finalize();

    loading.progress(0.86, 'Ginigising ang mga tao…');
    await nextFrame();
    this.environment = new Environment(this.scene, this.world);
    this.environment.onThunder = () => this.audio.play('thunder', { volume: 0.45, delay: 0.3 });
    this.player = new Player(this, this.scene);
    this.npcs = new NPCManager(this, NPC_DEFS);
    this.stealth = new StealthSystem(this);
    this.survival = new SurvivalSystem(this);
    this.story = new Story(this);
    this.sceneManager = new SceneManager(this);
    this.diorama = new Diorama();
    this.deathScene = new DeathSequence(this);
    this.defaultModules = Object.fromEntries([...this.world.modules.values()].map((m) => [m.id, m.state]));
    this.defaultEmitters();
    this.applySettings({}, { save: false });
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode === 'playing' && !this.director && !this.ui.top) this.openPause();
      if (document.hidden) this.audio.suspend();
      else this.audio.resume();
    });
    const unlock = () => {
      this.audio.unlock();
      this.audio.setVolumes(this.settings.volumes);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    this.input.onKey((code) => this.onKey(code));

    loading.progress(1, 'Handa na.');
    this.ui.closeAll();
    this.toTitle();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  defaultEmitters() {
    this.emitters = (this.world.emitterSpots || []).map((spot) => {
      const em = this.audio.emitter(spot.name, spot.x, spot.y, { volume: spot.volume, range: spot.range });
      em.level = spot.level;
      em.tag = spot.tag;
      return em;
    });
  }

  applySettings(patch, { save = true } = {}) {
    Object.assign(this.settings, patch);
    const s = this.settings;
    this.input.setBindings(s.bindings);
    this.audio.setVolumes(s.volumes);
    this.renderer.setQuality(s.quality, s.resScale, { outline: s.outline });
    this.environment?.setQuality(s.quality);
    this.camera.shakeEnabled = s.shake;
    this.camera.reducedMotion = s.reducedMotion;
    document.documentElement.style.setProperty('--text-scale', s.textScale);
    document.body.classList.toggle('reduced-motion', !!s.reducedMotion);
    if (!s.subtitles) this.ui.clearSubtitle();
    this.ui.lastHud = '';
    if (save) this.save.saveSettings(s);
  }

  resize() {
    this.renderer.resize();
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.resize(aspect);
    this.diorama?.resize(aspect);
    this.deathScene?.resize(aspect);
  }

  /* --------------------------- game flow ---------------------------- */

  newSession() {
    this.session += 1;
    this.director = null;
    this.paused = false;
    this.dead = false;
    this.deathShown = false;
    this.pulses = [];
    this.scheduler.reset();
    this.ui.reset();
    this.dialogue?.reset();
    this.audio.stopVoices();
    this.audio.muffle(0);
    Object.assign(this.effects, { fade: 0, distortion: 0, staticAmt: 0, danger: 0, desat: 0, flash: 0, letterbox: 0 });
    for (const w of this.writings) w.mesh.removeFromParent();
    this.writings = [];
  }

  toTitle() {
    this.newSession();
    this.mode = 'title';
    this.areaName = '';
    this.ui.showHud(false);
    this.world.setActiveGroups([]);
    this.stealth.reset();
    this.deathShown = false;
    this.diorama.setState({ broken: 0, flat: 0, shadows: 0.35, breathe: 0.4, sun: 0, falling: 0 }, true);
    this.diorama.view([0, 8, 40], [-5.5, 5.8, 0], true);
    this.audio.ambience({ rain: 0.35, wind: 0.3, city: 0.15 });
    this.audio.music('menu', 2);
    for (const em of this.emitters || []) em.enabled = false;
    this.ui.open(titleScreen(this));
  }

  /** Apply a state to the world (new game or load). */
  applyState(state) {
    this.state = state;
    for (const [id, m] of this.world.modules) this.world.setModule(id, state.modules[id] ?? this.defaultModules[id] ?? 0, { instant: true });
    this.npcs.reset();
    this.stealth.reset();
    this.survival.reset();
    this.world.activeKey = '';
    const p = state.position;
    this.player.place(p.x, p.y, p.z);
    this.player.facing = p.facing || 1;
    this.player.character.facing = this.player.facing;
    this.player.control = true;
    this.player.flashOn = false;
    this.player.carry = null;
    this.story.onLoad();
    this.sceneManager.reset();
    this.ui.lastHud = '';
  }

  async newGame() {
    this.newSession();
    this.applyState(freshState());
    this.mode = 'playing';
    this.effects.fade = 1;
    this.ui.showHud(false);
    await playIntro(this);
  }

  /** Called when the intro finishes or is skipped. */
  beginPlay() {
    this.director = null;
    this.effects.letterbox = 0;
    this.camera.release();
    for (const em of this.emitters || []) em.enabled = true;
    this.sceneManager.reset();
    this.sceneManager.update(0.016, true);
    this.camera.snap(this.player.pos, this.player.facing);
    this.ui.showHud(true);
    this.ui.clearSubtitle();
    this.story.start();
  }

  requestSkip() {
    if (this.director) this.skipRequested = true;
  }

  /** The three endings: narrated over the diorama, then the ending card. */
  async playEnding(code) {
    const s = this.state;
    if (s.flags.ending) return;
    s.flags.ending = code;
    this.save.recordEnding(code);
    this.player.control = false;
    this.director = { view: 'diorama', grade: DIORAMA_GRADE };
    this.ui.closeDialogue();
    this.ui.showHud(false);
    this.effects.letterbox = 1;
    this.effects.danger = 0;
    this.effects.desat = 0;
    this.audio.music(null, 1.5);
    this.audio.ambience({ rain: 0.25, wind: 0.3, city: 0.1 }, 2);
    const session = this.session;
    const say = async (id) => {
      if (this.session !== session) throw new Error('ending-aborted');
      const handle = await this.audio.voice(id);
      const text = this.audio.lineText(id);
      this.ui.subtitle('', text);
      await this.scheduler.wait(handle.duration + 1);
      this.ui.clearSubtitle(text);
    };
    let title = '';
    let text = '';
    try {
      if (code === 'A') {
        this.diorama.setState({ broken: 0, flat: 0, shadows: 0.5, breathe: 0.45, sun: 0 }, true);
        this.diorama.view([8, 12, 34], [0, 9, 0], true);
        await say('end_a_1');
        await say('end_a_2');
        await say('end_a_3');
        await say('end_a_4');
        title = 'Ang Upuan';
        text = 'Umupo ka. Umakyat ang pamilya mo — at may bagong bata sa ibaba na nagtatanong kung kailan sila aakyat. Walang sumagot. Dahil ang dating nasa ibaba, siya na ngayon ang nasa itaas.';
        this.audio.music('hollow', 3);
      } else if (code === 'B') {
        const good = s.helped.length >= 4 || s.reputation > 10;
        this.diorama.setState({ broken: 1, shadows: 0.9, breathe: 0.2 }, true);
        this.diorama.view([14, 8, 58], [0, 6, 0], true);
        this.audio.play('rumble', { volume: 0.9 });
        this.camera.shake(0.4);
        await say('end_b_1');
        await say(good ? 'end_b_good' : 'end_b_bad');
        title = 'Ang Pingga';
        text = good
          ? 'Gumuho ang mga pader. Sa unang pagkakataon, nagtulungan ang mga taga iba’t ibang antas — at nagsimulang maglakad ang mga pader palabas sa totoong mundo.'
          : 'Gumuho ang mga pader. Ngunit sa gitna ng alikabok, may nag-aagawan pa rin sa hagdan. Hindi pa rin tapos.';
        this.audio.music(good ? 'hope' : 'tension', 3);
      } else {
        this.diorama.setState({ flat: 1, sun: 1, shadows: 0, broken: 0, breathe: 0.1 }, true);
        this.diorama.view([0, 5, 46], [0, 4, 0], true);
        this.audio.ambience({ garden: 0.6, wind: 0.3, rain: 0 }, 3);
        await say('end_c_1');
        await say('end_c_2');
        await say('end_c_3');
        await say('end_c_4');
        title = 'Ang Tunay na Araw';
        text = 'Binuksan mo ang lahat ng radyo. Nang tumigil ang pag-aagawan sa hagdan, nagutom ang nasa ilalim — at nang gutumin ito, bumukas ang mga pader. Sa labas, may totoong araw. Patag. At walang sinumang kailangang umakyat.';
        this.audio.music('hope', 4);
      }
    } catch {
      return; // session changed (load / quit)
    }
    await this.scheduler.wait(2.2);
    this.ui.subtitle('', '');
    this.ui.clearSubtitle();
    this.ui.open(endingScreen(this, { code, title, text, decisions: s.decisions }));
  }

  continueGame() {
    const slot = this.save.latestSlot();
    if (slot) this.loadGame(slot);
  }

  loadGame(slot) {
    const result = this.save.load(slot);
    if (!result.ok) {
      this.toast(result.error, { kind: 'bad', duration: 7 });
      if (this.ui.top) this.ui.top.refresh?.();
      return false;
    }
    this.newSession();
    this.applyState(normalizeState(result.data.state));
    this.mode = 'playing';
    this.effects.fade = 1;
    this.ui.showHud(true);
    for (const em of this.emitters || []) em.enabled = true;
    this.sceneManager.update(0.016, true);
    this.camera.snap(this.player.pos, this.player.facing);
    this.fadeTo(0, 1.2);
    this.toast('Na-load ang laro.', { kind: 'info' });
    this.story.resume();
    return true;
  }

  snapshot() {
    const s = this.state;
    const p = this.player.pos;
    s.position = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), facing: this.player.facing };
    s.modules = Object.fromEntries([...this.world.modules.values()].map((m) => [m.id, m.state]));
    return structuredClone(s);
  }

  canSave() {
    return this.mode === 'playing' && !this.director && !this.dead && !this.dialogue.active && this.player.grounded && !this.player.rail && !this.story.locked;
  }

  saveGame(slot) {
    if (!this.canSave()) {
      this.save.lastError = 'Hindi puwedeng mag-save sa gitna ng eksena o habang nasa hagdan.';
      return false;
    }
    const state = this.snapshot();
    const summary = { day: state.day, money: state.money, area: this.areaName || '' };
    const ok = this.save.save(slot, state, summary);
    if (ok && slot !== 'auto') this.toast('Na-save ang laro.', { kind: 'good' });
    return ok;
  }

  autosaveSoon() {
    this.autosaveTimer = Math.max(this.autosaveTimer, 1.2);
  }

  updateAutosave(dt) {
    if (this.autosaveTimer <= 0) return;
    this.autosaveTimer -= dt;
    if (this.autosaveTimer <= 0) {
      if (!this.canSave() || this.stealth.alerted()) {
        this.autosaveTimer = 1;
        return;
      }
      if (!this.saveGame('auto')) this.toast(this.save.lastError, { kind: 'bad' });
    }
  }

  /* ------------------------------ menus ----------------------------- */

  openPause() {
    if (this.mode !== 'playing' || this.ui.top) return;
    this.audio.duck(0.4);
    this.ui.open(pauseScreen(this));
  }

  resume() {
    if (!this.ui.top) this.audio.duck(1);
  }

  onKey(code) {
    if (this.ui.handled.has(code)) return;
    if (this.mode !== 'playing' || this.ui.top || this.director || this.dead) return;
    const input = this.input;
    if (input.matches(code, 'pause')) {
      this.input.justPressed.delete(code);
      this.openPause();
      return;
    }
    if (this.dialogue.active || this.ui.dialogueOpen || this.story.locked) return;
    let screen = null;
    if (input.matches(code, 'inventory')) screen = inventoryScreen(this);
    else if (input.matches(code, 'journal')) screen = journalScreen(this);
    else if (input.matches(code, 'map')) screen = mapScreen(this);
    if (screen) {
      input.justPressed.delete(code);
      this.ui.open(screen);
    }
  }

  busy() {
    return !!(this.ui.top || this.ui.dialogueOpen || this.dialogue.active || this.director || this.dead || this.mode !== 'playing');
  }

  /* ----------------------------- effects ---------------------------- */

  toast(text, opts) {
    this.ui.toast(text, opts);
    if (opts?.kind !== 'item') this.audio.play('toast', { volume: 0.2 });
  }

  fadeTo(value, seconds = 1) {
    const from = this.effects.fade;
    return this.scheduler.tween(seconds, (k) => (this.effects.fade = from + (value - from) * k));
  }

  tweenEffect(name, value, seconds = 1) {
    const from = this.effects[name];
    return this.scheduler.tween(seconds, (k) => (this.effects[name] = from + (value - from) * k));
  }

  flashEffect(name, amount, seconds) {
    this.pulses.push({ name, amount, t: 0, seconds });
  }

  redFlash(amount = 0.5) {
    this.flashColor.set('#8a0d0d');
    this.flashEffect('flash', amount, 0.5);
  }

  /** Fullscreen toggle (hides the browser chrome). Optional labelEl's text is
   *  refreshed to 'Buksan' / 'Lumabas' once the state settles. */
  toggleFullscreen(labelEl) {
    const el = document.documentElement;
    const active = () => document.fullscreenElement || document.webkitFullscreenElement;
    if (active()) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) {
        this.toast?.('Hindi sinusuportahan ng browser na ito ang fullscreen.', { kind: 'info' });
      } else {
        Promise.resolve(req.call(el)).catch(() => {});
        try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch {}
      }
    }
    if (labelEl) {
      setTimeout(() => {
        labelEl.textContent = active() ? 'Lumabas' : 'Buksan';
      }, 350);
    }
  }

  wallWriting(text, x, y) {
    const { texture, width, height } = signTexture(text, { bg: null, fg: '#e8d8d0', size: 24, border: null });
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false });
    const h = 0.55;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry((h * width) / height, h), material);
    mesh.position.set(x, y, -2.2);
    this.scene.add(mesh);
    this.writings.push({ mesh, t: 0 });
  }

  radioMurmur() {
    const id = ['radio_1', 'radio_2', 'radio_3'][Math.floor(Math.random() * 3)];
    this.audio.voice(id, { volume: 0.35 }).then((v) => {
      this.ui.subtitle('Radyo (malayo)', this.audio.lineText(id));
      v.finished.then(() => this.ui.clearSubtitle(this.audio.lineText(id)));
    });
  }

  emitNoise(x, y, loudness) {
    this.stealth.noise(x, y, loudness);
  }

  damage(amount, cause = 'hit') {
    if (this.dead || this.player.invulnerable > 0 || this.mode !== 'playing') return;
    const stats = this.state.stats;
    stats.health = clamp(stats.health - amount, 0, 100);
    this.player.invulnerable = 1.2;
    this.audio.play('hurt', { volume: 0.7 });
    this.redFlash(0.45);
    this.camera.shake(0.2);
    if (stats.health <= 0) this.die(cause);
    else if (stats.health < 35) this.ui.toast('Mahina na ang katawan mo. Kumain o magpahinga.', { kind: 'warn' });
  }

  die(cause = 'fall') {
    if (this.dead || this.mode !== 'playing') return;
    this.dead = true;
    this.survival.die(cause);
  }

  periodLabel() {
    return this.state.flags.night ? 'Gabi' : 'Umaga';
  }

  /* ------------------------------ frame ----------------------------- */

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    try {
      this.step(dt);
    } catch (err) {
      this.errors.push(String(err?.stack || err));
      if (this.errors.length < 5) console.error(err);
    }
  }

  step(dt) {
    this.time += dt;
    const paused = this.mode === 'playing' && !!this.ui.top;
    this.ui.updateDialogue(dt);
    if (!paused) {
      this.scheduler.update(dt);
      if (this.mode === 'playing') this.updatePlay(dt);
    }
    this.updatePulses(dt);
    this.renderFrame(dt, paused);
    this.audio.update();
    this.input.endFrame();
    this.ui.handled.clear();
  }

  updatePlay(dt) {
    const s = this.state;
    s.playTime += dt;
    if (this.dead) {
      this.survival.update(dt);
      this.deathScene.update(dt);
      return;
    }
    if (this.director) {
      this.director.update?.(dt);
      const view = this.director.view || 'world';
      if (view === 'diorama') return;
      const focus = this.director.focus || this.player.pos;
      this.world.setActiveGroups(this.director.groups || ['ibaba', 'stairs']);
      this.world.update(dt, this.time, this.director.inside || null);
      this.director.actors?.forEach((a) => a.update(dt));
      if (this.director.npcs !== false) this.npcs.update(dt);
      this.environment.update(dt, focus, this.camera.camera, this.renderer, { indoor: this.director.indoor, moodName: this.director.mood });
      this.camera.update(dt, null);
      return;
    }
    const player = this.player;
    this.world.update(dt, this.time, player.pos);
    player.update(dt, this.input);
    this.survival.update(dt);
    this.npcs.update(dt);
    this.stealth.update(dt);
    this.story.update(dt);
    this.hunger.update(dt);
    this.sceneManager.update(dt);
    this.environment.update(dt, player.pos, this.camera.camera, this.renderer, {
      indoor: !!this.sceneManager.current?.interior,
      moodName: null,
    });
    this.updateInteraction();
    this.updateWritings(dt);
    this.updateAutosave(dt);
    this.ui.updateHud();
    this.ui.updateBubbles();
    this.camera.update(dt, player.pos, player.facing, Math.abs(player.vel.x) > 0.5 || !!player.rail);
    this.audio.setListener(player.pos.x, player.pos.y + 1);
  }

  updatePulses(dt) {
    const e = this.effects;
    const extra = {};
    for (const p of this.pulses) {
      p.t += dt;
      const k = Math.sin(Math.PI * clamp(p.t / p.seconds, 0, 1));
      extra[p.name] = Math.max(extra[p.name] || 0, p.amount * k);
    }
    this.pulses = this.pulses.filter((p) => p.t < p.seconds);
    const u = this.renderer.uniforms;
    for (const key of Object.keys(e)) u[key].value = Math.min(1, e[key] + (extra[key] || 0));
    u.flashColor.value.copy(this.flashColor);
  }

  updateWritings(dt) {
    for (const w of this.writings) {
      w.t += dt;
      w.mesh.material.opacity = Math.max(0, Math.min(1, w.t / 1.5, (9 - w.t) / 2.5)) * (0.55 + 0.25 * Math.sin(w.t * 9));
      if (w.t > 9) {
        w.mesh.removeFromParent();
        w.mesh.material.map.dispose();
        w.mesh.material.dispose();
        w.mesh.geometry.dispose();
      }
    }
    this.writings = this.writings.filter((w) => w.t <= 9);
  }

  renderFrame(dt, paused) {
    const view = this.dead ? 'death' : this.mode === 'title' ? 'diorama' : this.director?.view || 'world';
    if (view === 'diorama') {
      this.diorama.update(dt);
      this.renderer.updateGrade(this.director?.grade || DIORAMA_GRADE, dt, 3);
      this.renderer.render(this.diorama.scene, this.diorama.camera, this.time);
    } else if (view === 'death') {
      this.renderer.updateGrade(this.deathScene.grade, dt, 4);
      this.renderer.render(this.deathScene.scene, this.deathScene.camera, this.time);
    } else if (this.scene && this.mode === 'playing') {
      this.renderer.render(this.scene, this.camera.camera, this.time);
    }
  }

  /* --------------------------- interaction -------------------------- */

  updateInteraction() {
    const player = this.player;
    const input = this.input;
    if (this.busy() || !player.control || player.rail || this.story.locked) {
      this.ui.prompt(null);
      return;
    }
    if (input.pressed('throw')) this.stealth.throwCan();
    if (input.pressed('flashlight')) player.toggleFlashlight();
    if (player.hidden) {
      this.ui.prompt('Lumabas sa taguan');
      if (input.pressed('interact')) this.stealth.toggleHide();
      return;
    }
    if (this.ui.cooldown > 0) return;

    let best = null;
    let bestD = Infinity;
    let bestDoor = null;
    let bestDoorD = Infinity;
    for (const it of this.world.interactables) {
      if (Math.abs(player.pos.y - it.y) > 1.3) continue;
      const d = Math.abs(player.pos.x - it.x);
      if (d > it.r) continue;
      if (Math.abs(player.pos.z - it.z) > (it.zr ?? 1.7)) continue;
      if (it.visible && !it.visible(this)) continue;
      if (it.door && d < bestDoorD) {
        bestDoor = it;
        bestDoorD = d;
      }
      if (d < bestD) {
        best = it;
        bestD = d;
      }
    }
    // Standing in a doorway always means "go through", even if someone to
    // talk to is standing just beside it (Bea camps next to the front door).
    if (bestDoor) {
      best = bestDoor;
      bestD = bestDoorD;
    } else {
      const npc = this.npcs.nearest(player);
      if (npc && npc.dist < bestD + 0.25) {
        this.ui.prompt(npc.npc.def.label ? `${npc.npc.def.label}` : `Kausapin si ${npc.npc.name}`);
        if (input.pressed('interact') && player.grounded) this.story.talk(npc.npc);
        return;
      }
    }
    if (best) {
      const text = typeof best.prompt === 'function' ? best.prompt(this) : best.prompt;
      this.ui.prompt(text, best.key);
      const doorUp = best.door === 'in' && input.pressed('up') && !this.world.depthZoneAt(player.pos.x, player.pos.y);
      if ((input.pressed('interact') || doorUp) && player.grounded) best.onUse(this);
      return;
    }
    const node = this.world.nodeNear(player.pos.x, player.pos.y, 0.75);
    if (node && Math.abs(player.pos.z) < 0.9) {
      const rails = this.world.railsAt(node.id);
      const up = rails.some((r) => r.up);
      const down = rails.some((r) => r.down);
      if (up || down) {
        const key = up && down ? `${input.label('up')}/${input.label('down')}` : up ? input.label('up') : input.label('down');
        this.ui.prompt(up && down ? 'Umakyat o bumaba' : up ? 'Umakyat' : 'Bumaba', key);
        return;
      }
    }
    this.ui.prompt(null);
  }
}

const DIORAMA_GRADE = { saturation: 0.95, contrast: 1.08, exposure: 1.05, vignette: 0.75, tint: new THREE.Color('#ffffff'), lift: new THREE.Color('#05060a') };

function nextFrame() {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

export { damp };
