// Daanang Ilalim — the tunnel under the west end of Ibaba.

import { mat } from '../kit/materials.js';

export function buildUnder(world) {
  const g = world.createGroup('under');
  const b = g.builder;
  const wall = mat('concrete_dirty', '#6d6a63');
  const floor = mat('concrete_dirty', '#57544e');

  // floor and walls of the tunnel
  b.block(-117, -97, -10.4, -10, -4.6, 1.4, floor);
  b.solid(-117, -97, -10.4, -10, -4.6, 1.4);
  b.block(-117, -97, -10, -6.2, -5.4, -4.6, wall);
  b.block(-117, -116.6, -10, -6, -4.6, 1.4, wall);
  b.block(-97.4, -97, -10, -6, -4.6, 1.4, wall);
  b.block(-117, -97, -6.6, -6.2, -5.4, 1.4, mat('concrete', '#5f5c55'));
  // pipes and cables
  for (let x = -116; x < -98; x += 4.5) {
    b.cyl(x + 2, -6.6, -4.2, 0.12, 0.12, 4.4, mat('rust', '#7f6a5b'), { rz: Math.PI / 2, seg: 8, shadow: false });
    b.box(x, -6.9, -3.4, 0.5, 0.14, 0.14, mat('metal', '#5c6064'), { shadow: false });
  }
  b.block(-114, -110, -10, -9.2, -3.2, -1.6, mat('concrete_dirty', '#6a675f'));
  b.solid(-114, -110, -10, -9.2, -3.2, -1.6);
  // a single caged lamp
  b.lamp(-107, -6.9, -2.4, '#8fa8c0', 7, 10, { flicker: true });
  b.box(-107, -6.7, -2.4, 0.5, 0.3, 0.5, mat('metal', '#4a4e52'), { shadow: false });
  // water on the floor
  b.block(-112, -104, -9.99, -9.97, -2.6, 0.4, mat('water', '#3d4c55'), { shadow: false, receive: false });
  // graffiti from the missing
  b.sign(-111.5, -7.6, -4.55, ['SI RAMON', 'DITO SIYA DUMADAAN'], { h: 0.7, bg: '#2a2620', fg: '#cfc3a8', border: null });
  b.sign(-101.8, -7.4, -4.55, 'Huwag kang bumaba nang mag-isa', { h: 0.45, bg: null, fg: '#9aa8b0', border: null, size: 14 });

  world.addArea({
    id: 'ilalim',
    name: 'Daanang Ilalim',
    level: 'under',
    x0: -117,
    x1: -97,
    y0: -11,
    y1: -6,
    dangerous: false,
    cam: { dist: 12, height: 2.6, look: 1.6 },
  });

  world.emitterSpots = world.emitterSpots || [];
  world.emitterSpots.push({ name: 'drips', x: -107, y: -8, volume: 0.5, range: 14, level: 'under' });
  world.emitterSpots.push({ name: 'rumble', x: -110, y: -8, volume: 0.3, range: 18, level: 'under' });
}
