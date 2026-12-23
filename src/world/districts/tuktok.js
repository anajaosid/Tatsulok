// TUKTOK - the top of the triangle: gardens, gated houses, a facility
// hidden under the lawn, and the way to the Tugatog. Floor at y = 60.

import * as THREE from 'three';
import { mat, glow, gloss } from '../kit/materials.js';
import { Builder } from '../kit/Builder.js';
import * as P from '../kit/props.js';
import { ladder, doorway } from '../kit/architecture.js';
import { seeded } from '../../core/util.js';

const Y = 60;

export function buildTuktok(world) {
  const g = world.createGroup('tuktok');
  const b = g.builder;
  const rnd = seeded(91);

  // ---- ground: pale stone, kept clean ----
  b.solid(-56, 67, Y - 3, Y, -12, 6);
  const stone = mat('marble', '#d8d3c8');
  const path = mat('tile', '#cfc9bb');
  b.block(-56, 67, Y - 0.3, Y, -1.8, 1.8, path);
  b.block(-56, 67, Y - 0.35, Y, -3.8, -1.8, stone);
  b.block(-56, 67, Y - 0.35, Y, 1.8, 2.6, stone);
  b.block(-56, 67, Y - 1.2, Y - 0.3, -14, -3.8, mat('concrete', '#9b968c'));
  b.block(-56, 67, Y - 1.2, Y - 0.3, 2.6, 6, mat('concrete', '#8f8b82'));
  for (let x = -52; x < 64; x += 8) b.box(x, Y - 0.29, 0, 3.2, 0.02, 0.1, mat('painted_clean', '#e8e2d2'), { shadow: false });

  villas(world, b, rnd);
  centralGarden(world, b, rnd);
  hq(world, b);
  facilityHatch(world, b);
  tuktokArrival(world, b);
  tugatogAccess(world, b);

  // ---- areas ----
  world.addArea({ id: 't_pasada', name: 'Pasada Kanluran', level: 'tuktok', x0: -56, x1: -38, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 't_mansyon', name: 'Mga Mansyon', level: 'tuktok', x0: -38, x1: -8, y0: Y - 2, y1: Y + 6, cam: { dist: 17 } });
  world.addArea({ id: 't_hardin', name: 'Hardin sa Tuktok', level: 'tuktok', x0: -8, x1: 40, y0: Y - 2, y1: Y + 8, cam: { dist: 18, height: 4.6 } });
  world.addArea({ id: 't_hq', name: 'HQ', level: 'tuktok', x0: 40, x1: 60, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 't_shell', name: 'Gilid ng Tatsulok', level: 'tuktok', x0: 60, x1: 67, y0: Y - 2, y1: Y + 24 });

  world.addDepthZone({ x0: -34, x1: -12, y: Y, zMin: -6, zMax: 0.6 });
  world.addDepthZone({ x0: 12, x1: 30, y: Y, zMin: -6, zMax: 0.6 });
}

/* --------------------------------------------------- west villas */

function villas(world, b, rnd) {
  b.block(-56, 67, Y, Y + 8, -13.2, -12.2, mat('painted', '#cfc9bd'));

  // Belen's service gate area
  P.facade(b, { x0: -55, x1: -44, y: Y, z: -3.6, h: 4.6, depth: 3.2, floors: 1, wall: mat('painted', '#c9c2b0'), seed: 3, lit: 0.5, roof: 'yero', grill: false });
  b.sign(-49.5, Y + 4.0, -3.54, ['PASEO DE FLORES'], { h: 0.5, bg: '#2f5d4a', fg: '#eef7f0', stripe: '#eef7f0' });

  // Isabel's cage - barred windows
  P.facade(b, { x0: -30, x1: -18, y: Y, z: -3.6, h: 5.6, depth: 3.4, floors: 2, wall: mat('painted', '#d8d2c0'), seed: 6, lit: 0.25, grill: true });
  for (let i = 0; i < 5; i++) b.box(-28.8 + i * 2.4, Y + 1.7, -3.5, 0.07, 1.5, 0.07, mat('metal', '#3a3f46'), { shadow: false });

  // Senora / Senor row
  P.facade(b, { x0: -37, x1: -31, y: Y, z: -3.6, h: 6.4, depth: 3.4, floors: 2, wall: mat('painted', '#e3ddd0'), seed: 8, lit: 0.6, roof: 'flat' });
  P.facade(b, { x0: -17, x1: -8, y: Y, z: -3.6, h: 6.8, depth: 3.4, floors: 2, wall: mat('painted', '#ded6c6'), seed: 11, lit: 0.55, roof: 'flat' });
  P.chandelier(b, -12.5, Y + 5.6, -5.4, 0.7);

  P.hedge(b, -55, -44, Y, -2.6, 0.7);
  P.hedge(b, -30, -18, Y, -2.6, 0.8);
  P.flowerBed(b, -37, -31, Y, -2.5, '#ff7d92');
  P.flowerBed(b, -17, -8, Y, -2.5, '#ffd23f');
  P.tree(b, -41, Y, -5.2, { r: 1.3, h: 3.4, shape: 'round', seed: 21 });
  P.tree(b, -20.5, Y, -5.6, { r: 1.1, h: 3.0, shape: 'round', seed: 22 });
  P.streetLamp(world, b, -46, Y, -3.4, { color: '#ffe6bf', h: 4.6 });
  P.streetLamp(world, b, -22, Y, -3.4, { color: '#ffe6bf', h: 4.6 });
  P.bench(b, -35.5, Y, -2.4, 1.8, '#8a7a5f');
  P.statueClimber(b, -44.5, Y, -1.0);
}

/* ------------------------------------------------ central garden */

function centralGarden(world, b, rnd) {
  P.fountain(world, b, 6, Y, -4.4);
  P.tree(b, -2, Y, -5.4, { r: 1.6, h: 4.2, shape: 'round', seed: 31 });
  P.tree(b, 15, Y, -5.2, { r: 1.4, h: 3.8, shape: 'round', seed: 32 });
  P.tree(b, 30, Y, -5.6, { r: 1.5, h: 4.0, shape: 'round', seed: 33 });
  P.hedge(b, -6, 2, Y, -2.7, 0.75);
  P.hedge(b, 10, 20, Y, -2.7, 0.75);
  P.hedge(b, 24, 36, Y, -2.7, 0.75);
  P.flowerBed(b, 2, 8, Y, -2.6, '#ff4f6d');
  P.flowerBed(b, 22, 30, Y, -2.6, '#b06df2');
  P.flowerBed(b, -6, -1, Y, -2.6, '#ff9f43');
  P.bench(b, 0.5, Y, -2.3, 2.0, '#9a8a6a');
  P.bench(b, 26, Y, -2.3, 2.0, '#9a8a6a');
  P.streetLamp(world, b, 4, Y, -3.5, { color: '#ffe6bf', h: 5 });
  P.streetLamp(world, b, 28, Y, -3.5, { color: '#ffe6bf', h: 5, flicker: true });
  P.column(b, -7.4, Y, -5.8, 5.4, '#efe9da');
  P.column(b, 37.4, Y, -5.8, 5.4, '#efe9da');
  // the long view wall
  b.block(-8, 40, Y, Y + 1.2, -7.4, -7.0, mat('painted', '#e6e0d2'));
  P.poster(b, 14.6, Y + 3.4, -3.56, ['ANG TUKTOK', 'PINANGANGALAGAAN'], { h: 0.9, bg: '#efe6d0', fg: '#2f5d4a', stripe: '#2f5d4a' });
  b.sign(6, Y + 4.6, -3.54, ['TUKTOK', 'HARDIN PAMPUBLIKO'], { h: 0.7, bg: '#2f5d4a', fg: '#eef7f0', stripe: '#eef7f0' });
}

/* ------------------------------------------------------------- HQ */

function hq(world, b) {
  P.room(world, b, {
    id: 'hq',
    x0: 50, x1: 59.4, y: Y, zFront: -2.4, zBack: -7.4, h: 4.4,
    doorX: 54.6, windowsAt: [51.6, 57.4],
    facadeWall: mat('painted', '#cfd4d9'), doorColor: '#2f3d4f',
    floor: mat('tile', '#c4c8cc'),
  });
  doorway(world, { id: 'hq', x: 54.6, y: Y, label: 'HQ', inZ: -4.8, outZ: 0 });
  P.officeDesk(b, 56.8, Y, -5.4, { monitor: true, papers: false, screen: '#bfe3ff' });
  P.filingCabinet(b, 50.6, Y, -6.8, '#7d8a80');
  P.partition(b, 53, Y, -5.8, 0.1, 1.35, 2.2);
  P.fluorescent(world, b, 54.6, Y + 3.6, -5.2, { intensity: 9, range: 8 });
  P.poster(b, 58.9, Y + 2.4, -7.1, ['SECURITY', 'LEVEL 1'], { h: 0.8, bg: '#1f2a44', fg: '#e8c14a' });

  // Don's key safe - isabel quest stage 1
  b.block(57.6, 59.2, Y + 0.9, Y + 1.9, -7.2, -6.9, mat('metal', '#4a515b'));
  b.box(58.4, Y + 1.4, -6.88, 0.5, 0.5, 0.04, glow('#7dff9a', 0.7), { shadow: false });
  world.addInteractable({
    id: 'hq_safe',
    x: 58.4, y: Y, z: -5.4, r: 1.3, zr: 2.2,
    prompt: (game) => (game.quests.is('isabel', 1) ? 'Lagayan ng susi — kunin ang gate key' : 'Lagayan ng susi'),
    visible: (game) => game.player.pos.z < -1.6,
    onUse: (game) => game.story.hqSafe(),
  });

  b.sign(54.6, Y + 4.6, -2.38, ['HQ - MONTENEGRO'], { h: 0.55, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a' });
}

/* ------------------------------------------- facility hatch (m7) */

function facilityHatch(world, b) {
  // trapdoor in the lawn
  b.block(-49.6, -46.4, Y - 0.1, Y + 0.1, -4.6, -1.6, mat('metal', '#5d6570'));
  for (let i = 0; i < 4; i++) b.box(-49.2 + i * 0.8, Y + 0.12, -3.1, 0.5, 0.04, 2.4, mat('rust', '#7f6353'), { shadow: false });
  b.sign(-48, Y + 1.5, -1.5, ['PASILIDAD', 'BATANG HAGDAN'], { h: 0.45, bg: '#d9d2bd', fg: '#7a1f1f' });
  P.pipeRun(b, -51.5, -46, Y + 0.35, -4.9, 0.12, '#6d7378');
  world.addInteractable({
    id: 'facility_hatch',
    x: -48, y: Y, z: -1.4, r: 1.5, zr: 2.4,
    prompt: (game) => (game.quests.is('m7', 1) ? 'Bukas na pasilidad — bumaba' : 'Saranghela ng pasilidad'),
    visible: (game) => Math.abs(game.player.pos.z) < 2.2,
    onUse: (game) => game.story.useFacility(),
  });
}

/* ------------------------------------- ladder arrival from Gitna */

function tuktokArrival(world, b) {
  // the stair from m1 lands here at x66 - a service balcony on the shell
  b.block(62.5, 67, Y - 0.4, Y, -5.4, -1.4, mat('metal', '#6d7378'));
  b.block(62.3, 62.7, Y, Y + 1.0, -5.4, -1.4, mat('rust', '#7f6353'));
  for (const x of [63.2, 64.6, 66]) b.box(x, Y + 1.6, -5.3, 0.1, 3.2, 0.1, mat('rust', '#8a6b55'));
  b.box(66.4, Y + 3.2, -3.4, 0.4, 0.3, 0.3, glow('#ffd9a0', 0.8), { shadow: false });
  b.sign(64, Y + 3.4, -1.46, ['HAGDAN MULA SA GITNA'], { h: 0.5, bg: '#2f5d7a', fg: '#eef3f7', stripe: '#eef3f7' });
}

/* ------------------------------------------- the Tugatog ladder */

function tugatogAccess(world, b) {
  // spire base against the shell
  b.block(21.6, 26.4, Y, Y + 4, -6.4, -4.2, mat('painted', '#e6e0d2'));
  b.sign(24, Y + 2.6, -4.1, ['TUGATOG', 'HANGGANG DULO'], { h: 0.6, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a' });

  const stairs = world.groups.get('stairs');
  if (stairs) ladder(stairs.builder, 24, Y, 82, -4.6, '#c9c3b2');
  world.addNode('a1', 24, Y, 0, 'tuktok');
  world.addNode('a2', 24, 82, 0, 'apex');
  world.addRail('a1', 'a2', 'ladder', {
    via: [[24, Y, -4.4], [24, 82, -4.4]], flag: 'tugatogOpen', group: 'stairs', surface: 'metal',
  });

  world.addInteractable({
    id: 'tugatog_stair',
    x: 24, y: Y, z: -1.4, r: 1.6, zr: 2.4,
    prompt: (game) => (game.state.flags.tugatogOpen ? 'Hagdan patungong Tugatog (W)' : 'Pribadong hagdan — sarado'),
    visible: (game) => Math.abs(game.player.pos.z) < 2.2,
    onUse: (game) => game.story.useTugatogStair(),
  });
}
