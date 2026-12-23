// The central staircase: Ibaba to Gitna — one connected switchback flight
// (right, left, right), no moving parts, no gaps.

import { mat } from '../kit/materials.js';
import { stairFlight, catwalk } from '../kit/architecture.js';
import * as P from '../kit/props.js';

const Z = -2.4;

export function buildStairs(world) {
  const g = world.createGroup('stairs');
  const b = g.builder;
  const concrete = mat('concrete', '#96928a');
  const step = mat('concrete', '#8f8b83');

  // great columns
  for (const x of [30.6, 49.4]) b.cyl(x, 15, -4.6, 0.7, 0.85, 30, concrete, { seg: 12 });

  // flight A: street to the first landing (last step top = 9.9 = landing top)
  stairFlight(b, [31, 0, Z], [45.6, 9.9, Z], { width: 2.1, step });
  catwalk(b, 43.6, 48.6, 9.94, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(43.6, 48.6, 9.5, 9.9, Z - 1.1, Z + 1.1);

  // flight B: the middle leg of the switchback — static, always connected
  stairFlight(b, [47.2, 9.9, Z], [31.6, 20, Z], { width: 2.1, step });

  // landing 2 and flight C (last step top = 31.6, above the Gitna floor)
  catwalk(b, 29.4, 34.4, 20.04, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(29.4, 34.4, 19.7, 20, Z - 1.1, Z + 1.1);
  stairFlight(b, [31, 20, Z], [46.2, 31.6, Z], { width: 2.1, step });
  // raised stairhead on the Gitna floor — sits ON the deck (no coplanar
  // z-fight) and lets the stairs read from above instead of being buried
  b.block(43, 50, 31.2, 31.64, -4.4, 0.4, mat('checker', '#9aa398'));
  b.solid(43, 50, 31.1, 31.64, -4.4, 0.4);
  for (const cx of [43.8, 46.6, 49.4]) {
    b.box(cx, 30.8, -3.9, 0.34, 1.6, 0.34, mat('metal', '#6b7075'));
    b.box(cx, 30.8, -0.1, 0.34, 1.6, 0.34, mat('metal', '#6b7075'));
  }
  // safety rail along the back edge of the stairhead
  for (let rx = 43.3; rx <= 50; rx += 1.1)
    b.box(rx, 32.1, -4.3, 0.07, 1.0, 0.07, mat('rust', '#9b7660'), { shadow: false });
  b.box(46.6, 32.6, -4.3, 6.7, 0.07, 0.09, mat('rust', '#9b7660'), { shadow: false });
  // three steps down to the street on the east side (each top 0.4 lower)
  const down = mat('concrete', '#8f8b83');
  b.block(50, 50.6, 30, 31.24, -1.4, 0.6, down);
  b.block(50.6, 51.2, 30, 30.84, -1.4, 0.6, down);
  b.block(51.2, 51.8, 30, 30.44, -1.4, 0.6, down);
  b.block(51.8, 52.4, 30, 30.04, -1.4, 0.6, down);
  b.solid(50, 50.6, 30, 31.24, -1.4, 0.6);
  b.solid(50.6, 51.2, 30, 30.84, -1.4, 0.6);
  b.solid(51.2, 51.8, 30, 30.44, -1.4, 0.6);
  b.solid(51.8, 52.4, 30, 30.04, -1.4, 0.6);
  // filler under landing 2 (kept 6 mm below the grating to avoid z-fighting)
  b.block(29.4, 34.4, 19.86, 19.94, -4.4, 0.2, mat('concrete', '#8f8b83'));

  // rails
  world.addNode('s0', 33, 0, 0, 'stairs');
  // s1 sits in the landing's walk lane (the catwalk spans z −3.5…−1.3), so the
  // ride drops you ON the floor instead of mid-air at z 0; y = grating top
  world.addNode('s1', 45.6, 9.94, -2.4);
  // s2 in landing 2's walk lane — z 0 there has NO floor (it used to drop you
  // twenty metres to the street the moment you let go of W)
  world.addNode('s2', 31.4, 20.04, -2.6, 'stairs');
  // s3 on the raised stairhead (y 31.6, above the Gitna deck)
  world.addNode('s3', 45, 31.64, 0, 'stairs');
  world.addRail('s0', 's1', 'stair', {
    via: [[31.4, 0.4, -1.5], [45.4, 9.8, -1.5]],
    flag: 'cleared',
    group: 'stairs',
    surface: 'concrete',
  });
  world.addRail('s1', 's2', 'stair', {
    via: [[46.6, 10.4, -1.5], [31.2, 19.8, -1.5]],
    flag: 'cleared',
    group: 'stairs',
    surface: 'concrete',
  });
  world.addRail('s2', 's3', 'stair', {
    via: [[31.4, 20.4, -1.5], [45.4, 30.6, -1.5]],
    flag: 'cleared',
    group: 'stairs',
    surface: 'concrete',
    onEnd: (game, node) => {
      if (node === 's3') game.story.topOfStairs();
    },
  });

  // "W" hint at the foot of the stairs — in FRONT of the flight so it reads
  (function wSign() {
    b.sign(35.7, 2.6, -1.15, ['W — AKYAT', 'HAGDAN PA GITNA'], { h: 0.9, bg: '#f5d547', fg: '#111111', stripe: '#111111' });
    b.box(35.7, 1.3, -1.21, 0.1, 2.6, 0.1, mat('metal', '#6b7075'));
  })();
  // gate warning, mounted on landing 1 instead of hidden behind the flight
  b.sign(44.8, 11.4, -1.18, ['▲ HAGDAN PAATAS ▲', 'KUMAPIT'], { h: 0.9, bg: '#f5d547', fg: '#111', stripe: '#111' });
  b.box(44.8, 10.65, -1.24, 0.1, 1.5, 0.1, mat('metal', '#6b7075'));

  // continuous backdrop behind the whole staircase — fills the y 15–30 band
  // where the ibaba group has already hidden itself and gitna hasn't started,
  // so the upper flights never float in front of a white void
  b.block(14, 60, 15, 34, -14.2, -13.2, mat('concrete_dirty', '#6b6a66'));
  b.block(14, 60, 33.4, 34, -13.1, -13.0, mat('concrete', '#7d796f'));
  world.addInteractable({
    id: 'hagdan_hint',
    x: 34.3, y: 0, z: -0.5, r: 2.1, zr: 1.5, key: 'W',
    prompt: (game) => (game.state.flags.cleared
      ? 'Umakyat sa Gitna — pindutin ang W'
      : 'Umakyat sa Gitna (W) — kailangan ng pahintulot'),
    onUse: (game) => game.toast('Gamitin ang W para umakyat sa hagdan.', { kind: 'info' }),
  });
  // warning signs and clutter
  P.wires(b, 30, 50, 16, -4.2, 6, 71);
  b.lamp(46.5, 11.6, -4.4, '#cfe0ff', 8, 9, { flicker: true });
  b.lamp(31.5, 21.6, -4.4, '#ffe2b0', 8, 9, { flicker: true });
  b.lamp(46.8, 33.2, -4.1, '#ffe2b0', 7, 8.5, { flicker: true });
}
