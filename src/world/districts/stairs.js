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

  // flight A: street to the first landing (last step top = 9.9 = landing top).
  // The landing's west end starts AT A's top step (45.6) so the flight meets
  // the platform at its edge instead of the deck hanging past the stair.
  stairFlight(b, [31, 0, Z], [45.6, 9.9, Z], { width: 2.1, step });
  catwalk(b, 45.6, 48.6, 9.94, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(45.6, 48.6, 9.5, 9.9, Z - 1.1, Z + 1.1);

  // flight B: the middle leg of the switchback — static, always connected
  stairFlight(b, [47.2, 9.9, Z], [31.6, 20, Z], { width: 2.1, step });

  // landing 2 and flight C — C lands flush with the Gitna deck (y 30). The
  // deck is cut open over the flight (see gitna.js), so the stair rises
  // through a stairwell mouth, subway-style: no raised platform, nothing
  // blocking the floor on either side.
  catwalk(b, 29.4, 34.4, 20.04, Z, { width: 2.2, color: '#7a7f84' });
  b.solid(29.4, 34.4, 19.7, 20, Z - 1.1, Z + 1.1);
  stairFlight(b, [31, 20, Z], [46.2, 30, Z], { width: 2.1, step });
  // solid treads on C only, so you can stroll down from the deck to
  // landing 2 (A and B stay rail-only — walking them would bypass the
  // clearance gate). Each tread mirrors stairFlight's own step box.
  {
    const n = Math.round(10 / 0.32); // == stairFlight's step count for C
    const sx = 15.2 / n, sy = 10 / n;
    for (let i = 0; i < n; i++) {
      const cx = 31 + sx * (i + 0.5);
      const top = 20 + sy * (i + 1);
      b.solid(cx - (sx + 0.04) / 2, cx + (sx + 0.04) / 2, top - 0.28, top, Z - 1.05, Z + 1.05);
    }
  }
  // filler under landing 2 (kept 6 mm below the grating to avoid z-fighting)
  b.block(29.4, 34.4, 19.86, 19.94, -4.4, 0.2, mat('concrete', '#8f8b83'));

  // rails
  world.addNode('s0', 33, 0, 0, 'stairs');
  // s1 sits in the landing's walk lane (the catwalk spans z −3.5…−1.3), so the
  // ride drops you ON the floor instead of mid-air at z 0; y = grating top.
  // x 47.6: just east of flight B's bottom step, so standing here puts that
  // last step AT your feet instead of B's steps slicing through your legs.
  world.addNode('s1', 47.6, 9.94, -2.4);
  // s2 in landing 2's walk lane — z 0 there has NO floor (it used to drop you
  // twenty metres to the street the moment you let go of W)
  world.addNode('s2', 31.4, 20.04, -2.6, 'stairs');
  // s3 on the deck at floor level, beside the stairwell mouth — step off in
  // any direction and you're simply walking on the Gitna floor
  world.addNode('s3', 45, 30, 0, 'stairs');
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
  // gate warning, mounted west of the A/B junction so it never sits on top of
  // the step where the two flights meet the platform
  b.sign(41.5, 11.6, -1.18, ['▲ HAGDAN PAATAS ▲', 'KUMAPIT'], { h: 0.9, bg: '#f5d547', fg: '#111', stripe: '#111' });
  b.box(41.5, 10.85, -1.24, 0.1, 1.5, 0.1, mat('metal', '#6b7075'));

  // balustrade around the stairwell mouth — makes the opening read from the
  // deck like a subway entrance and stops accidental walk-offs. East end is
  // open (the entrance at the top tread); the south side stops at x44.8 so
  // the ride surfaces through the gap instead of clipping the rail.
  (function mouthRails() {
    const railMat = mat('rust', '#9b7660');
    const post = (x, y, z) => b.box(x, y + 0.5, z, 0.07, 1.0, 0.07, railMat, { shadow: false });
    const barH = (x0, x1, y, z) => b.box((x0 + x1) / 2, y, z, x1 - x0, 0.07, 0.09, railMat, { shadow: false });
    // north rim (stands on the apron, 0.4 m below the road)
    for (let x = 37.9; x <= 46.2; x += 1.1) post(x, 29.6, -3.6);
    barH(37.8, 46.22, 30.6, -3.6);
    b.solid(37.8, 46.22, 29.6, 30.5, -3.65, -3.55);
    // south rim, west part only (gap x44.8–46.22 = ride exit / step-up)
    for (let x = 37.9; x <= 44.7; x += 1.1) post(x, 30, -1.3);
    barH(37.8, 44.8, 31.0, -1.3);
    b.solid(37.8, 44.8, 30, 30.9, -1.3, -1.2);
    // west rim (walkers approach from the east deck)
    for (let z = -3.5; z <= -1.4; z += 1.05) post(37.8, 30, z);
    b.box(37.8, 31.0, -2.45, 0.09, 0.07, 2.3, railMat, { shadow: false });
    b.solid(37.7, 37.8, 30, 30.9, -3.6, -1.3);
  })();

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
  // steady: this lamp sits on the A/B junction — when it flickered dark the
  // lower steps of flight B vanished against the backdrop and the landing
  // looked detached from the stair
  b.lamp(46.5, 11.6, -4.4, '#cfe0ff', 8, 9);
  b.lamp(31.5, 21.6, -4.4, '#ffe2b0', 8, 9, { flicker: true });
  b.lamp(46.8, 33.2, -4.1, '#ffe2b0', 7, 8.5, { flicker: true });
}
