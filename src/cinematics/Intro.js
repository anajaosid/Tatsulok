// The opening cinematic: the triangle from outside, then the room you wake in.

import * as THREE from 'three';
import { MOODS } from '../world/Environment.js';

const GRADE = {
  saturation: 0.75,
  contrast: 1.07,
  exposure: 1.0,
  vignette: 0.82,
  tint: new THREE.Color('#e6edf5'),
  lift: new THREE.Color('#04050a'),
};

class Skip extends Error {}

export async function playIntro(game) {
  const g = game;
  const session = g.session;
  const guard = () => {
    if (g.session !== session) throw new Skip();
    if (g.skipRequested) throw new Skip();
  };

  const wait = async (seconds) => {
    const total = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const step = 0.1;
    for (let t = 0; t < total; t += step) {
      guard();
      await g.scheduler.wait(Math.min(step, total - t));
    }
  };

  // Never let a missing/slow narration file stall the cinematic.
  const safeVoice = async (id) => {
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), 4000);
    });
    const result = await Promise.race([g.audio.voice(id), timeout]);
    clearTimeout(timer);
    if (result) return result;
    g.audio.voice(id).then((late) => late?.stop?.()).catch(() => {});
    const duration = g.audio.estimate(id);
    return { duration, stop() {}, finished: Promise.resolve() };
  };

  const narrate = async (id, pause = 0.8) => {
    guard();
    const handle = await safeVoice(id);
    const text = g.audio.lineText(id);
    g.ui.subtitle('', text);
    await wait(handle.duration + pause);
    g.ui.clearSubtitle(text);
  };

  const shot = async ({ pos, look, state, snap = false, hold = 0 }) => {
    guard();
    if (state) g.diorama.setState(state, snap);
    g.diorama.view(pos, look, snap);
    if (hold) await wait(hold);
  };

  // reset the world for the cinematic
  g.ui.showHud(false);
  g.ui.forceSubtitles = true;
  g.skipRequested = false;
  g.effects.letterbox = 1;
  g.effects.fade = 1;
  g.effects.staticAmt = 0;
  g.director = { view: 'diorama', grade: GRADE };
  g.audio.music(null, 0.5);
  g.audio.ambience({ rain: 0.6, wind: 0.45, city: 0.35, crowd: 0.15 }, 2);
  g.diorama.setState({ shadows: 0.4, breathe: 0.35, broken: 0, flat: 0, sun: 0, falling: 0 }, true);
  g.ui.skipHint('Esc — laktawan', 0);

  try {
    /* 1 — black: traffic, wind, static */
    g.diorama.view([2.5, 1.6, 30], [-2, 2.4, 0], true);
    await wait(1.4);
    await g.fadeTo(0, 2.2);
    await narrate('intro_01', 0.9);

    /* 2 — reveal the whole civilization */
    await shot({ pos: [16, 11, 74], look: [0, 6.5, 0], state: { shadows: 0.5 }, hold: 1.2 });
    await narrate('intro_02', 1.0);

    /* 3 — IBABA */
    g.ui.titleCard('IBABA — ANG MGA NASA ILALIM', '', 3.6);
    await shot({ pos: [-7.6, 3.0, 16.5], look: [-6.6, 1.7, 0], state: { shadows: 0.6 }, hold: 1.4 });
    await narrate('intro_03', 0.5);
    await shot({ pos: [6, 4.5, 24], look: [-1, 2.4, 0], hold: 1.2 });
    await narrate('intro_04', 0.9);
    await shot({ pos: [-9.4, 2.2, 12.5], look: [-8.4, 1.4, 0], hold: 0.6 });
    await narrate('intro_child', 1.1);
    g.flashEffect('staticAmt', 0.75, 0.7);
    g.audio.play('pa_chime', { volume: 0.5 });
    await shot({ pos: [-6.4, 3.4, 19], look: [-6.8, 2.0, 0], hold: 0.5 });
    await narrate('intro_pa', 0.9);

    /* 4 — GITNA */
    g.ui.titleCard('GITNA — ANG MGA NAGSISIKAP', '', 3.6);
    await shot({ pos: [4, 8.6, 34], look: [0, 7.6, 0], state: { shadows: 0.4, breathe: 0.3 }, hold: 1.3 });
    await narrate('intro_05', 0.6);
    await shot({ pos: [-5.5, 8.0, 22], look: [-4.6, 7.2, 0], hold: 1.1 });
    await narrate('intro_06', 1.0);
    await narrate('intro_manager', 1.2);

    /* 5 — TUKTOK */
    g.ui.titleCard('TUKTOK — ANG MGA NASA ITAAS', '', 3.6);
    await shot({ pos: [7, 13.4, 26], look: [2.5, 12.6, 0], state: { shadows: 0.3, breathe: 0.5 }, hold: 1.3 });
    await narrate('intro_07', 0.8);
    g.flashColor.set('#fff3d6');
    g.flashEffect('flash', 0.3, 0.8);
    await shot({ pos: [4.2, 13.0, 18], look: [3.4, 12.4, 0], hold: 0.7 });
    await narrate('intro_rich', 0.9);
    await shot({ pos: [-4, 13.6, 30], look: [0, 12.8, 0], hold: 1.0 });
    await narrate('intro_08', 1.0);

    /* 6 — people climbing, falling, disappearing */
    await shot({ pos: [1.5, 7.4, 36], look: [0, 7.0, 0], state: { falling: 1, breathe: 0.4 }, hold: 1.2 });
    await narrate('intro_09', 1.6);
    await narrate('intro_10', 1.4);

    /* 7 — the triangle from outside, shadows beneath */
    await shot({ pos: [-14, 9, 70], look: [0, 6, 0], state: { shadows: 1, falling: 0 }, hold: 1.6 });
    await narrate('intro_11', 2.0);
    g.flashEffect('staticAmt', 0.9, 1.2);
    await shot({ pos: [-16, 6.5, 56], look: [0, 5, 0], hold: 1.4 });
    await narrate('intro_12', 1.4);
  } catch (err) {
    if (!(err instanceof Skip)) throw err;
  }

  await wakeUp(g, wait, session);
}

async function wakeUp(g, wait, session) {
  const sessionChanged = () => g.session !== session;
  const guard = () => {
    if (sessionChanged() || g.skipRequested) throw new Skip();
  };
  const skipped = g.skipRequested;
  g.ui.skipHint(null);
  g.state.flags.woken = true;
  g.audio.ambience({ rain: 0.2, wind: 0.12, city: 0.25, crowd: 0.05 }, skipped ? 0.2 : 2.5);
  g.player.place(-16.8, 0, -4);
  g.player.facing = 1;
  g.director = { view: 'world', focus: { x: -16, y: 1.6, z: -4 }, groups: ['ibaba', 'stairs'], indoor: true, mood: 'ibaba' };
  g.world.setActiveGroups(['ibaba', 'stairs']);
  g.environment.update(0.016, { x: -16, y: 1.6, z: -4 }, g.camera.camera, g.renderer, { indoor: true, moodName: 'ibaba' });

  try {
    if (!skipped) {
      let timer;
      const timeout = new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), 4000);
      });
      const result = await Promise.race([g.audio.voice('intro_wake'), timeout]);
      clearTimeout(timer);
      const handle = result || { duration: g.audio.estimate('intro_wake') };
      if (!result) g.audio.voice('intro_wake').then((late) => late?.stop?.()).catch(() => {});
      const text = g.audio.lineText('intro_wake');
      g.ui.subtitle('???', text);
      await wait(handle.duration + 0.9);
      g.ui.clearSubtitle(text);
      guard();
      // the camera reveals the room
      g.camera.cut([-16.4, 2.1, -1.0], [-16.8, 1.5, -4.6], [-14.4, 2.5, -0.4], [-16.2, 1.4, -5.0], 7);
      await wait(1.1);
      g.fadeTo(0, 1.8);
      await wait(4.6);
      guard();
    } else {
      g.effects.fade = 0;
      g.camera.snap(g.player.pos, 1);
    }
  } catch (err) {
    if (err instanceof Skip && sessionChanged()) throw err; // load/quit: don't start play
    if (!(err instanceof Skip)) throw err;
    // skip pressed during the wake-up: fall through to the shared ending
    g.effects.fade = 0;
    g.camera.snap(g.player.pos, 1);
  }

  g.director = null;
  g.camera.release();
  g.effects.letterbox = 0;
  g.effects.staticAmt = 0;
  g.ui.forceSubtitles = false;
  g.ui.skipHint(null);
  g.ui.clearSubtitle(); // never leave a narration line stranded on screen
  g.beginPlay();
}
