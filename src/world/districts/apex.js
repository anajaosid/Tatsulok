// TUGATOG - the very tip. One room of impossible light, and the man
// who owns the staircase. Platform at y = 82.

import * as THREE from 'three';
import { mat, glow, gloss } from '../kit/materials.js';
import * as P from '../kit/props.js';

const Y = 82;

export function buildApex(world) {
  const g = world.createGroup('apex');
  const b = g.builder;

  // platform inside the narrowing tip (half-width here is ~40)
  b.solid(12, 38, Y - 3, Y, -11, 5);
  const marble = mat('marble', '#e8e3d6');
  b.block(12, 38, Y - 0.3, Y, -2.2, 2.2, marble);
  b.block(12, 38, Y - 0.35, Y, -4.6, -2.2, gloss('marble', '#efe9dc', 70));
  b.block(12, 38, Y - 0.35, Y, 2.2, 3.4, marble);
  b.block(12, 38, Y - 1.4, Y - 0.3, -12, -4.6, mat('painted', '#d8d2c2'));
  b.block(12, 38, Y - 1.4, Y - 0.3, 3.4, 5, mat('painted', '#cdc7b8'));

  // the inner walls of the tip
  b.block(12, 38, Y, Y + 7, -6.2, -5.8, mat('painted', '#efe9da'));
  b.block(11.6, 12, Y, Y + 7, -6.2, 3.4, mat('painted', '#e6e0d0'));
  b.block(38, 38.4, Y, Y + 7, -6.2, 3.4, mat('painted', '#e6e0d0'));
  // open front railing - the drop beyond
  for (let x = 13; x < 38; x += 2) b.box(x, Y + 0.55, 3.3, 0.09, 1.1, 0.09, mat('metal', '#c9c3b2'), { shadow: false });
  b.box(25, Y + 1.14, 3.3, 25.6, 0.1, 0.14, mat('metal', '#b8b2a0'));

  // Aurelio's place
  b.block(21, 27, Y, Y + 0.5, -5.4, -3.4, mat('parquet', '#8a6a45'));
  P.chandelier(b, 24, Y + 5.4, -4.4, 1.1);
  P.officeDesk(b, 24, Y + 0.5, -4.6, { monitor: false, papers: true });
  b.block(23.2, 24.8, Y + 0.5, Y + 1.6, -5.3, -4.9, mat('painted', '#3a2f1f'));
  b.box(24, Y + 2.1, -5.1, 1.2, 1.0, 0.3, glow('#ffd99a', 0.5), { shadow: false });
  P.statueClimber(b, 33.5, Y, -1.2);
  P.column(b, 14.5, Y, -5.4, 6.4, '#efe9da');
  P.column(b, 35.5, Y, -5.4, 6.4, '#efe9da');
  P.flowerBed(b, 28, 36, Y, -2.9, '#ffd23f');
  P.poster(b, 16.5, Y + 3.2, -5.7, ['ANG TATSULOK', 'ISA. WALANG IBA.'], { h: 1.0, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a' });
  b.sign(24, Y + 6.6, -5.74, ['TUGATOG'], { h: 0.8, bg: '#1f2a44', fg: '#e8c14a', stripe: '#e8c14a', lit: true });

  // arrival ladder from the Tuktok (geometry lives in the stairs group)
  const stairs = world.groups.get('stairs');
  if (stairs) {
    const sb = stairs.builder;
    sb.block(21.6, 26.4, Y - 0.4, Y, -5.4, -3.6, mat('metal', '#6d7378'));
    sb.block(21.4, 21.8, Y, Y + 1.0, -5.4, -3.6, mat('rust', '#7f6353'));
  }

  world.addArea({ id: 'tugatog', name: 'Tugatog', level: 'apex', x0: 12, x1: 38, y0: Y - 2, y1: Y + 9, cam: { dist: 17, height: 4.4 }, safe: true });
}
