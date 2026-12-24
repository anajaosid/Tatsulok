// GITNA - the middle of the triangle: offices, permits, jeeps and people
// who still believe the climb is worth it. Floor at y = 30.

import * as THREE from 'three';
import { mat, glow, gloss } from '../kit/materials.js';
import { Builder } from '../kit/Builder.js';
import * as P from '../kit/props.js';
import { ladder, doorway } from '../kit/architecture.js';
import { seeded } from '../../core/util.js';

const Y = 30;

export function buildGitna(world) {
  const g = world.createGroup('gitna');
  const b = g.builder;
  const rnd = seeded(77);

  // ---- ground: a clean-ish concrete deck ----
  // Stairwell mouth: flight C rises through the deck here (subway-style),
  // so the collision slab, road and sidewalk are cut around the opening.
  // HX1 is the exact east edge of C's top tread (46.22) — flush, no lip.
  const HX0 = 37.8, HX1 = 46.22, HZ0 = -3.6, HZ1 = -1.3;
  b.solid(-70, HX0, Y - 3, Y, -12, 6);
  b.solid(HX1, 97, Y - 3, Y, -12, 6);
  b.solid(HX0, HX1, Y - 3, Y, -12, HZ0);
  b.solid(HX0, HX1, Y - 3, Y, HZ1, 6);
  const street = mat('asphalt', '#b9b7b2');
  const walk = mat('sidewalk', '#b3aea4');
  b.block(-70, HX0, Y - 0.4, Y, -1.7, 1.7, street);
  b.block(HX1, 97, Y - 0.4, Y, -1.7, 1.7, street);
  b.block(HX0, HX1, Y - 0.4, Y, HZ1, 1.7, street);
  b.block(-70, HX0, Y - 0.4, Y + 0.002, -3.6, -1.7, walk);
  b.block(HX1, 97, Y - 0.4, Y + 0.002, -3.6, -1.7, walk);
  b.block(-70, 97, Y - 0.4, Y + 0.002, 1.7, 2.5, mat('concrete_dirty', '#8f8b83'));
  b.block(-70, 97, Y - 1.4, Y - 0.4, -14, -3.6, mat('concrete_dirty', '#77736c'));
  b.block(-70, 97, Y - 1.4, Y - 0.4, 2.5, 6, mat('concrete_dirty', '#6d6a63'));
  // shaft liners: the deck's collision slab runs y27–30 but its visual skin
  // is only ~1.4 m thick, so the cut gets real walls — no sky peeking out
  // from under the road when you look into the stairwell.
  const liner = mat('concrete_dirty', '#5f5c56');
  b.block(HX0 - 0.15, HX0, Y - 3, Y - 0.4, HZ0, HZ1, liner); // west wall
  b.block(HX1, HX1 + 0.15, Y - 3, Y - 0.4, HZ0, HZ1, liner); // east wall
  b.block(HX0, HX1, Y - 3, Y - 1.4, HZ0 - 0.15, HZ0, liner); // north wall
  b.block(HX0, HX1, Y - 3, Y - 0.4, HZ1, HZ1 + 0.15, liner); // south wall
  // lane markings
  for (let x = -66; x < 94; x += 9) b.box(x, Y - 0.005, 0, 3.4, 0.02, 0.12, mat('painted_clean', '#d8d4c8'), { shadow: false });
  // drain grates
  for (let x = -64; x < 92; x += 17 + rnd() * 7) {
    b.box(x, Y - 0.006, 2.05, 1.0, 0.02, 0.4, mat('rust', '#4a443d'), { shadow: false });
  }

  officesWest(world, b, rnd);
  montemayor(world, b);
  streetEast(world, b, rnd);
  terminal(world, b);
  munisipyo(world, b);
  tuktokAccess(world, b);
  terminus(world, b);

  // ---- areas (HUD name + ambience) ----
  world.addArea({ id: 'g_kanluran', name: 'Terminal Kanluran', level: 'gitna', x0: -70, x1: -52, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_opisina', name: 'Mga Opisina', level: 'gitna', x0: -52, x1: -17, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_montemayor', name: 'Montemayor Holdings', level: 'gitna', x0: -17, x1: 16, y0: Y - 2, y1: Y + 6, cam: { dist: 16.5 } });
  world.addArea({ id: 'g_strada', name: 'Gitnang Daan', level: 'gitna', x0: 16, x1: 30, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_terminal', name: 'Terminal', level: 'gitna', x0: 30, x1: 50, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_sentro', name: 'Sentro ng Gitna', level: 'gitna', x0: 50, x1: 68, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_munisipyo', name: 'Munisipyo', level: 'gitna', x0: 68, x1: 84, y0: Y - 2, y1: Y + 6 });
  world.addArea({ id: 'g_hagdan', name: 'Hagdan Tuktok', level: 'gitna', x0: 84, x1: 97, y0: Y - 2, y1: Y + 22, cam: { dist: 17, height: 4.6 } });

  world.addDepthZone({ x0: -46, x1: -30, y: Y, zMin: -6, zMax: 0.6 });
  world.addDepthZone({ x0: 33, x1: 46, y: Y, zMin: -5, zMax: 0.6 });
  // stairwell band: keeps your lane put the whole way down flight C's
  // walkable treads (the ±1.2 m zones only cover the deck, and lane-0
  // damping would otherwise drag you off the steps mid-descent)
  world.addDepthZone({ x0: 29, x1: 46.3, y0: 19.4, y1: 31.2, zMin: -5, zMax: 0.6 });
}

/* ---------------------------------------------------- west offices */

function officesWest(world, b, rnd) {
  // back wall of the whole level
  b.block(-70, 97, Y, Y + 9, -13.4, -12.4, mat('concrete_dirty', '#8b877f'));

  // empleyado block: enterable room
  P.room(world, b, {
    id: 'opisina_west',
    x0: -48, x1: -30, y: Y, zFront: -2.4, zBack: -7.4, h: 3.8,
    doorX: -40, windowsAt: [-45, -35],
    facadeWall: mat('painted', '#a7a196'), doorColor: '#3f5d57',
  });
  doorway(world, { id: 'opisina_west', x: -40, y: Y, label: 'Maliliit na Opisina', inZ: -4.8, outZ: 0 });
  // interior
  P.officeDesk(b, -44, Y, -4.6, { monitor: false, papers: true });
  P.officeDesk(b, -38.6, Y, -4.6, { monitor: false, papers: true });
  P.filingCabinet(b, -47, Y, -6.6, '#8b8f86');
  P.partition(b, -41.6, Y, -5.4, 0.1, 1.3, 2.2);
  P.fluorescent(world, b, -39, Y + 3.2, -5, { flicker: true, intensity: 7, range: 7 });
  P.calendar(b, -33.4, Y + 1.9, -7.15);
  P.poster(b, -46.6, Y + 1.6, -7.15, ['REKORD MUNA', 'BAGO ANG TAO'], { h: 0.9, bg: '#e9dcae', fg: '#7a1f1f' });

  // a lone worker's post outside
  P.utilityPole(b, -56, Y, -3.4, 7);
  P.wires(b, -70, -30, Y + 6.4, -4.2, 4, 12);
  P.trashPile(b, -52.5, Y, -2.6, 4, 5);
  P.crate(b, -27.5, Y, -2.4, 0.7, 0.4);
  b.sign(-40, Y + 3.1, -2.34, ['MGA OPISINA', 'SAHIG 2'], { h: 0.8, bg: '#2f5d7a', fg: '#eef3f7', stripe: '#eef3f7' });

  // Joy's west terminal corner
  P.jeepney(b, -60, Y, -4.6, { sign: 'GITNA - KANLURAN', facing: -1 });
  P.bench(b, -66, Y, -2.4, 2.0, '#7a6a55');
  P.streetLamp(world, b, -54, Y, -3.2, { color: '#ffd9a0', h: 5.4 });
  P.fishballCart(b, -50.6, Y, -1.2);
  b.sign(-66, Y + 2.6, -5.4, ['PARADAHAN', 'Bawal ang matagal'], { h: 0.7, bg: '#f5d547', fg: '#111', stripe: '#111' });
}

/* ------------------------------------------------- Montemayor Holdings */

function montemayor(world, b) {
  P.room(world, b, {
    id: 'montemayor',
    x0: -17, x1: 14, y: Y, zFront: -2.4, zBack: -7.6, h: 4.2,
    doorX: -4, windowsAt: [-13, -8, 0, 5, 10],
    facadeWall: mat('painted', '#9aa0a6'), doorColor: '#2f3d4f',
    floor: mat('tile', '#c9c4b8'),
  });
  doorway(world, { id: 'montemayor', x: -4, y: Y, label: 'Montemayor Holdings', inZ: -4.8, outZ: 0 });

  // Salcedo's corner
  P.officeDesk(b, -9.4, Y, -5.2, { monitor: true, papers: true, screen: '#9fd8ff' });
  P.chair(b, -9.4, Y, -4.2, '#4a4a52', Math.PI);
  P.filingCabinet(b, -15.6, Y, -6.9, '#7d8a80');
  P.filingCabinet(b, -14.4, Y, -6.9, '#8b8478');
  // the crew at their desks
  P.officeDesk(b, -4.6, Y, -4.8, { monitor: true, papers: true });
  P.officeDesk(b, 1.5, Y, -4.8, { monitor: false, papers: true });
  P.officeDesk(b, 7.5, Y, -4.8, { monitor: false, papers: true });
  P.officeDesk(b, 12.4, Y, -4.8, { monitor: true, papers: false });
  P.partition(b, -11.8, Y, -5.6, 0.1, 1.35, 2.4);
  P.partition(b, 4.2, Y, -5.6, 0.1, 1.35, 2.4);
  P.fluorescent(world, b, -8, Y + 3.5, -5.2, { intensity: 9, range: 9 });
  P.fluorescent(world, b, 6, Y + 3.5, -5.2, { flicker: true, intensity: 8, range: 8 });
  P.counterWindow(b, -1, Y, -7.3, 3.2);
  P.poster(b, 13.6, Y + 2.1, -7.3, ['MONTEMAYOR', 'HOLDINGS'], { h: 1.2, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a' });
  P.poster(b, -16.6, Y + 1.8, -7.3, ['LISTAHAN', 'NG RELOKASYON'], { h: 0.9, bg: '#efe6d0', fg: '#7a1f1f' });
  P.calendar(b, -6.9, Y + 2.0, -7.35);

  // Records Room door at the back (m5)
  b.block(8.2, 12.4, Y, Y + 2.5, -7.55, -7.3, mat('metal', '#5d6570'));
  P.doorPanel(b, 10.3, Y, -7.28, { w: 1.5, h: 2.3, color: '#454d59', frame: '#2c333d' });
  b.sign(10.3, Y + 2.7, -7.26, ['RECORDS ROOM', 'AWTORISADO LAMANG'], { h: 0.6, bg: '#d9d2bd', fg: '#7a1f1f' });
  world.addInteractable({
    id: 'records_room',
    x: 10.3, y: Y, z: -5.4, r: 1.6, zr: 2.4,
    prompt: (game) => (game.quests.is('m5', 1) ? 'Records Room — kunin ang kopya' : 'Records Room — mga file'),
    visible: (game) => Math.abs(game.player.pos.z) > 1.4,
    onUse: (game) => game.story.recordsRoom(),
  });

  // office signs on the street
  b.sign(-4, Y + 4.4, -2.36, ['MONTEMAYOR HOLDINGS', 'SANDIGAN MANPOWER'], { h: 0.9, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a' });
}

/* ------------------------------------------------------- east street */

function streetEast(world, b, rnd) {
  P.facade(b, { x0: 18, x1: 28, y: Y, z: -3.4, h: 5.4, depth: 3.2, floors: 2, wall: mat('painted', '#b0a99c'), seed: 4, lit: 0.35, awning: '#4f6b7d' });
  P.facade(b, { x0: 50, x1: 66, y: Y, z: -3.4, h: 6.2, depth: 3.4, floors: 2, wall: mat('painted', '#a9b0a6'), seed: 9, lit: 0.3, roof: 'yero' });
  P.facade(b, { x0: 68.6, x1: 76, y: Y, z: -3.4, h: 5.8, depth: 3.2, floors: 2, wall: mat('painted', '#b8b0a2'), seed: 12, lit: 0.4 });

  P.streetLamp(world, b, 24, Y, -3.2, { color: '#cfe0ff', h: 5.6 });
  P.streetLamp(world, b, 56, Y, -3.2, { color: '#cfe0ff', h: 5.6 });
  P.utilityPole(b, 31, Y, -3.6, 7.5);
  P.wires(b, 16, 66, Y + 6.6, -4.4, 5, 31);
  P.queueRope(b, 70, 75.6, Y, -2.2);
  P.monobloc(b, 20.6, Y, -2.2, '#e9e6dc');
  P.monobloc(b, 22.2, Y, -2.4, '#dfe4ea');
  P.trashPile(b, 62, Y, -2.8, 7, 6);
  P.crate(b, 67.2, Y, -2.6, 0.8, 0.2);
  P.puddle(b, 44, Y + 0.01, 0.9, 1.5, 0.5, '#7f929c');
  b.sign(71, Y + 3.0, -3.34, ['MUNISIPYO', 'LUNGSOD NG TATSULOK'], { h: 0.85, bg: '#efe6d0', fg: '#1f4e8a', stripe: '#1f4e8a' });
}

/* ------------------------------------------------------------ terminal */

function terminal(world, b) {
  P.jeepney(b, 38, Y, -4.5, { sign: 'GITNA - TERMINAL', facing: 1 });
  // parked east of the stairwell mouth so its roof never clips the opening
  P.jeepney(b, 56.5, Y, -4.8, { sign: 'TUKTOK - IKOT', facing: -1, body: '#cfd4d9', stripe: '#2e6db4' });
  P.tricycle(b, 33.5, Y, -1.6, { color: '#3d7a68', facing: 1 });
  P.bench(b, 35.4, Y, -2.5, 2.2, '#7a6a55');
  // flicker lamp moved east of the stairwell mouth (x42 now hangs over the opening)
  P.streetLamp(world, b, 47.4, Y, -3.4, { color: '#ffe2b0', h: 6, flicker: true });
  P.loudspeaker(b, 48.4, Y + 4.6, -3.5, -1);
  b.sign(41, Y + 5.0, -3.3, ['TERMINAL', 'SUNOD NA BYAHE: 5 MIN'], { h: 0.7, bg: '#2f5d7a', fg: '#eef3f7', stripe: '#eef3f7' });
}

/* ----------------------------------------------------------- munisipyo */

function munisipyo(world, b) {
  P.room(world, b, {
    id: 'munisipyo',
    x0: 77, x1: 83.4, y: Y, zFront: -2.4, zBack: -7.2, h: 4.4,
    doorX: 80.2, windowsAt: [78.4, 82],
    facadeWall: mat('painted', '#cfc8b4'), doorColor: '#6f4a33',
    floor: mat('tile', '#b8b2a5'),
  });
  doorway(world, { id: 'munisipyo', x: 80.2, y: Y, label: 'Munisipyo', inZ: -4.6, outZ: 0 });
  P.counterWindow(b, 81.6, Y, -6.9, 2.6);
  P.filingCabinet(b, 77.6, Y, -6.6, '#8b8f86');
  P.queueRope(b, 78.2, 80, Y, -3.4);
  P.fluorescent(world, b, 80.2, Y + 3.6, -5, { intensity: 8, range: 7 });
  P.poster(b, 77.4, Y + 2.2, -6.95, ['PERMIT', 'AKLAS SA PILA'], { h: 0.8, bg: '#efe6d0', fg: '#1f4e8a' });

  // the records desk inside - Joy's permit
  world.addInteractable({
    id: 'munisipyo_records',
    x: 81.6, y: Y, z: -4.8, r: 1.4, zr: 2.2,
    prompt: (game) => (game.quests.is('joy', 0) ? 'Tanggapan ng Permit — ayusin ang rekord' : 'Tanggapan ng Permit'),
    visible: (game) => game.player.pos.z < -1.6,
    onUse: (game) => game.story.munisipyo(),
  });
}

/* ------------------------------------------------ map-end terminus */

function terminus(world, b) {
  // The deck stops at x −70 / 97; without these the world just ends in a
  // white sky with distant buildings floating in it.
  const wall = mat('concrete_dirty', '#77736c');
  const dark = mat('chb', '#5f5b54');
  for (const [x0, x1] of [[-84, -70], [97, 111]]) {
    b.block(x0, x1, Y - 6, Y + 13, -13.6, 6.2, wall);
    b.solid(x0, x1, Y - 6, Y + 13, -13.6, 6.2);
    // a few dark window slots so the end reads as a building, not a wall
    for (let wy = Y + 1.6; wy < Y + 11; wy += 3.1)
      for (let wx = x0 + 1.6; wx < x1 - 1; wx += 3.4)
        b.box(wx, wy, 6.22, 1.4, 1.7, 0.06, dark, { shadow: false });
    // roof cap
    b.block(x0 - 0.4, x1 + 0.4, Y + 13, Y + 13.7, -14, 6.6, mat('concrete', '#8f8b83'));
  }
}

/* ------------------------------------------- the way up (m6 gate) */

function tuktokAccess(world, b) {
  // shaft against the outer shell
  b.block(84.4, 87.6, Y, Y + 19, -5.6, -5.3, mat('yero', '#7b6b60'));
  b.sign(85.9, Y + 2.9, -5.24, ['HAGDAN PATAAS', 'SERBISYO - BAWAL'], { h: 0.5, bg: '#f5d547', fg: '#111', stripe: '#111' });
  for (const x of [84.5, 87.5]) b.box(x, Y + 9, -5.5, 0.16, 18, 0.16, mat('rust', '#7f6353'));

  // the ladder lives in the stairs group so it stays visible on every level
  const stairs = world.groups.get('stairs');
  if (stairs) ladder(stairs.builder, 86, Y, 48, -4.4, '#8a6b55');
  world.addNode('f1', 86, Y, 0, 'gitna');
  world.addNode('m1', 86, 48, 0, 'lab');
  world.addNode('f2', 66, 60, 0, 'tuktok');
  world.addRail('f1', 'm1', 'ladder', {
    via: [[86, Y, -4.2], [86, 48, -4.2]], flag: 'tuktokOpen', group: 'stairs', surface: 'metal',
  });
  world.addRail('m1', 'f2', 'stair', {
    via: [[86, 48, -4.2], [76, 54, -4.2], [66, 60, -4.2]], flag: 'tuktokOpen', group: 'stairs', surface: 'metal',
  });

  // little landing at y48 (the lab band) - solid all the way to the walkway
  // line so dismounting the ladder at node z0 doesn't drop you 18 metres
  if (stairs) {
    const sb = stairs.builder;
    sb.block(82, 90, 47.6, 48, -5.2, 0.4, mat('metal', '#6d7378'));
    sb.solid(82, 90, 47.6, 48, -5.2, 0.4);
    sb.block(81.8, 82.2, 48, 48.9, -5.2, -1.4, mat('rust', '#7f6353'));
    sb.box(89.4, Y + 19.4, -4.4, 0.5, 0.5, 0.5, glow('#e8b923', 0.9), { shadow: false });
  }

  world.addInteractable({
    id: 'tuktok_stair',
    x: 86, y: Y, z: -1.6, r: 1.7, zr: 2.6,
    prompt: (game) => (game.state.flags.tuktokOpen ? 'Hagdan pataas sa Tuktok (W)' : 'Serbisyong hagdan — naka-lock'),
    visible: (game) => Math.abs(game.player.pos.z) < 2.4,
    onUse: (game) => game.story.ascendTuktok(),
  });
}
