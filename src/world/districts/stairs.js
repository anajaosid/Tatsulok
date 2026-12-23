// The central staircase: Ibaba to Gitna, with the flight that refuses to stay
// aligned — and the lever that answers back.

import * as THREE from 'three';
import { mat } from '../kit/materials.js';
import { Builder } from '../kit/Builder.js';
import { stairFlight, catwalk, lever } from '../kit/architecture.js';
import * as P from '../kit/props.js';

const Z = -2.4;

export function buildStairs(world) {
  const g = world.createGroup('stairs');
  const b = g.builder;
  const concrete = mat('concrete', '#96928a');
  const step = mat('concrete', '#8f8b83');

  // great columns
  for (const x of [30.6, 49.4]) b.cyl(x, 15, -4.6, 0.7, 0.85, 30, concrete, { seg: 12 });

  // flight A: street to the first landing
  stairFlight(b, [31, 0, Z], [45.6, 9.9, Z], { width: 2.1, step });
  catwalk(b, 43.6, 48.6, 10, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(43.6, 48.6, 9.6, 10, Z - 1.1, Z + 1.1);

  // flight B lives in a module: it is the part that gets knocked out of line
  const spine = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const mb = new Builder(spine, data);
  stairFlight(mb, [7.8, -5, 0], [-7.8, 5, 0], { width: 2.1, step });
  mb.finalize();
  world.addModule({
    id: 'spine',
    group: spine,
    pivot: [39.4, 15, Z],
    angles: [0, -0.42],
    level: 'ibaba',
    parentGroup: 'stairs',
    solids: [[], []],
  });

  // landing 2 and flight C
  catwalk(b, 29.4, 34.4, 20, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(29.4, 34.4, 19.6, 20, Z - 1.1, Z + 1.1);
  stairFlight(b, [31, 20, Z], [46.2, 29.9, Z], { width: 2.1, step });
  // top platform joining the Gitna floor
  b.block(43, 50, 29.6, 30, -4.4, 0.2, mat('checker', '#9aa398'));
  b.solid(43, 50, 29.5, 30, -4.4, 0.2);
  b.block(29.4, 34.4, 19.9, 20, -4.4, 0.2, mat('concrete', '#8f8b83'));

  // rails
  world.addNode('s0', 33, 0, 0, 'stairs');
  // s1 sits in the landing's walk lane (the catwalk spans z −3.5…−1.3), so the
  // ride drops you ON the floor instead of mid-air at z 0
  world.addNode('s1', 45.6, 10, -2.4);
  world.addNode('s2', 31.4, 20, 0, 'stairs');
  world.addNode('s3', 45, 30, 0, 'stairs');
  world.addRail('s0', 's1', 'stair', {
    via: [[31.4, 0.4, -1.5], [45.4, 9.8, -1.5]],
    flag: 'cleared',
    group: 'stairs',
    surface: 'concrete',
    onEnd: (game, node) => {
      if (node === 's1') game.story.midStairs();
    },
  });
  world.addRail('s1', 's2', 'stair', {
    via: [[46.6, 10.4, -1.5], [31.2, 19.8, -1.5]],
    flag: 'm3Aligned', // you must pull the lever before the middle flight rides
    module: 'spine',
    moduleState: 0,
    group: 'stairs',
    surface: 'concrete',
  });
  world.addRail('s2', 's3', 'stair', {
    via: [[31.4, 20.4, -1.5], [45.8, 29.8, -1.5]],
    flag: 'cleared',
    group: 'stairs',
    surface: 'concrete',
    onEnd: (game, node) => {
      if (node === 's3') game.story.topOfStairs();
    },
  });

  // the lever that realigns the middle flight
  lever(b, 46.9, 10, -1.2, '#e8b93c');
  // "W" hint at the foot of the stairs — the climb key, plain as day
  b.sign(35.7, 2.6, -1.7, ['W — AKYAT', 'HAGDAN PA GITNA'], { h: 0.9, bg: '#f5d547', fg: '#111111', stripe: '#111111' });
  b.box(35.7, 1.3, -1.76, 0.1, 2.6, 0.1, mat('metal', '#6b7075'));
  world.addInteractable({
    id: 'hagdan_hint',
    x: 34.3, y: 0, z: -0.5, r: 2.1, zr: 1.5, key: 'W',
    prompt: (game) => (game.state.flags.cleared
      ? 'Umakyat sa Gitna — pindutin ang W'
      : 'Umakyat sa Gitna (W) — kailangan ng pahintulot'),
    onUse: (game) => game.toast('Gamitin ang W para umakyat sa hagdan.', { kind: 'info' }),
  });
  world.addInteractable({
    id: 'spine_lever',
    x: 46.9,
    y: 10,
    z: -1.2,
    r: 1.8,
    zr: 2.4,
    prompt: (game) =>
      game.state.flags.m3Aligned ? 'Pingga — nakaayos na' : game.state.flags.m3Stuck ? 'Ihanay ang nawalay na hagdan' : 'Lumang pingga sa landing',
    visible: (game) => game.state.flags.m3Stuck === true,
    onUse: (game) => game.story.useSpineLever(),
  });

  // warning signs and clutter
  b.sign(37, 12.5, -4.5, ['▲ HAGDAN PAATAS ▲', 'KUMAPIT'], { h: 1.1, bg: '#f5d547', fg: '#111', stripe: '#111' });
  P.wires(b, 30, 50, 16, -4.2, 6, 71);
  b.lamp(46.5, 11.6, -4.4, '#cfe0ff', 8, 9, { flicker: true });
  b.lamp(31.5, 21.6, -4.4, '#ffe2b0', 8, 9, { flicker: true });
}
