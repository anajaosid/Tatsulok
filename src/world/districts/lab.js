// PASILIDAD - the facility under the Tuktok garden. Damp, humming,
// and the last place anyone saw Tatay. Floor at y = 47.

import * as THREE from 'three';
import { mat, glow } from '../kit/materials.js';
import { Builder } from '../kit/Builder.js';
import * as P from '../kit/props.js';

const Y = 47;

export function buildLab(world) {
  const g = world.createGroup('lab');
  const b = g.builder;

  // shell
  b.solid(-53, -37, Y - 3, Y, -9, 2);
  b.block(-53, -37, Y - 0.02, Y + 0.02, -8.6, -1.4, mat('concrete', '#7d7a73'), { shadow: false });
  b.block(-53, -37, Y, Y + 3.6, -9, -8.6, mat('concrete_dirty', '#6a675f'));
  b.block(-53.3, -53, Y, Y + 3.6, -9, -1.4, mat('concrete_dirty', '#6a675f'));
  b.block(-37, -36.7, Y, Y + 3.6, -9, -1.4, mat('concrete_dirty', '#6a675f'));
  b.block(-53, -37, Y + 3.6, Y + 3.9, -9, -1.4, mat('concrete', '#5d5a54'));
  // front wall with the hatch opening (fades when inside via facade)
  const group = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const fb = new Builder(group, data);
  fb.block(-53, -49.4, Y, Y + 3.6, -1.6, -1.4, mat('painted', '#8b9096'));
  fb.block(-46.6, -37, Y, Y + 3.6, -1.6, -1.4, mat('painted', '#8b9096'));
  fb.block(-49.4, -46.6, Y + 2.4, Y + 3.6, -1.6, -1.4, mat('painted', '#8b9096'));
  P.doorPanel(fb, -48, Y, -1.38, { w: 2.4, h: 2.3, color: '#454d59', frame: '#2c333d', knob: false });
  fb.finalize();
  group.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.transparent = true;
    }
  });
  b.root.add(group);
  world.addFacade({ id: 'lab_front', group, x0: -53.3, x1: -36.7, y: Y, h: 3.6, z: -1.8 });

  // interior dressing
  P.pipeRun(b, -52.5, -37.5, Y + 3.3, -8.4, 0.16, '#6d7378');
  P.pipeRun(b, -52.5, -37.5, Y + 2.9, -8.4, 0.1, '#8a5a44');
  P.fluorescent(world, b, -50, Y + 3.4, -5, { flicker: true, intensity: 6, range: 7 });
  P.fluorescent(world, b, -41, Y + 3.4, -5, { intensity: 7, range: 7 });
  P.crate(b, -46.6, Y, -7.4, 0.9, 0.3);
  P.crate(b, -45.4, Y, -7.8, 0.7, 0.8);
  P.drum(b, -38.4, Y, -7.6, '#4a515b');
  P.filingCabinet(b, -43.4, Y, -8.1, '#6d7378');
  b.block(-47, -44.6, Y, Y + 0.8, -8.2, -7.4, mat('metal', '#5d6570'));
  P.poster(b, -52.9, Y + 2.2, -8.5, ['PASILIDAD 3', 'BAWAL PUMASOK'], { h: 0.7, bg: '#d9d2bd', fg: '#7a1f1f' });
  b.box(-44.6, Y + 1.2, -8.5, 0.7, 0.5, 0.05, glow('#ff6b6b', 0.55), { shadow: false });
  P.puddle(b, -46, Y + 0.01, -4.4, 1.6, 0.7, '#4a5a60');

  // the hatch back up to the garden
  world.addInteractable({
    id: 'lab_exit',
    x: -48, y: Y, z: -2.6, r: 1.5, zr: 1.8,
    prompt: () => 'Bumalik sa hardin',
    onUse: (game) => game.story.leaveFacility(),
  });

  // where Tatay was kept - the far end of the room, away from the doctor
  b.block(-51.8, -48.8, Y, Y + 0.35, -7.9, -6.5, mat('wood', '#6a5a45'));
  b.box(-50.3, Y + 0.5, -7.2, 2.6, 0.3, 1.2, mat('banig', '#b8a071'), { shadow: false });
  b.box(-51.3, Y + 0.75, -7.4, 0.5, 0.25, 0.7, mat('painted_clean', '#d8d2c0'), { shadow: false });
  b.sign(-50.3, Y + 1.7, -8.5, ['RAMON D. CRUZ'], { h: 0.3, bg: '#efe6d0', fg: '#1f2a44' });
  world.addInteractable({
    id: 'tatay_spot',
    x: -50.3, y: Y, z: -5.4, r: 1.6, zr: 2.6,
    prompt: (game) => (game.quests.is('m7', 2) ? 'Hanapin si Tatay' : 'Lumang higaan'),
    visible: (game) => game.player.pos.z < -2.2,
    onUse: (game) => game.story.findTatay(),
  });

  world.addArea({ id: 'pasilidad', name: 'Pasilidad sa Ilalim', level: 'lab', x0: -53, x1: -37, y0: Y - 2, y1: Y + 5, interior: true });
}
