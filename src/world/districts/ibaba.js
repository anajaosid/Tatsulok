// IBABA - the bottom of the triangle. Grey, wet, crowded and still alive.

import * as THREE from 'three';
import { mat, glow, gloss, additive } from '../kit/materials.js';
import { Builder } from '../kit/Builder.js';
import * as P from '../kit/props.js';
import { stairFlight, ladder, doorway, lever } from '../kit/architecture.js';
import { seeded } from '../../core/util.js';

export function buildIbaba(world) {
  const g = world.createGroup('ibaba');
  const b = g.builder;
  const rnd = seeded(31);

  // ground
  b.solid(-121, 121, -3, 0, -12, 6);
  b.solid(-122, -121, 0, 12, -12, 6);
  b.solid(121, 122, 0, 12, -12, 6);
  const street = mat('asphalt', '#c4c4c4');
  const walk = mat('sidewalk', '#a5a199');
  b.block(-122, -115, -0.4, 0, -3.2, 2.6, street);
  b.block(-101, 122, -0.4, 0, -1.6, 1.6, street);
  b.block(-115, -101, -0.4, 0, -1.6, 2.6, street);
  b.block(-101, 122, -0.4, 0.001, -3.4, -1.6, walk);
  b.block(-101, 122, -0.6, -0.1, 1.6, 2.4, mat('concrete_dirty', '#6d6a63'));
  b.block(-122, 122, -1.4, -0.4, -14, 2.4, mat('concrete_dirty', '#55524c'));
  b.block(-101, 122, -0.4, -0.02, -14, -3.4, mat('concrete_dirty', '#7a766e'));
  b.block(-122, -115, -0.4, -0.02, -14, -3.2, mat('concrete_dirty', '#7a766e'));
  // drain grates and manholes
  for (let x = -96; x < 118; x += 13 + rnd() * 6) {
    b.box(x, 0.01, 1.9, 1.1, 0.02, 0.45, mat('rust', '#4a443d'), { shadow: false });
    if (rnd() < 0.5) b.cyl(x + 5, 0.01, 0.2, 0.55, 0.55, 0.02, mat('rust', '#55504a'), { seg: 14, shadow: false });
  }
  // puddles
  for (const [x, z, rx, rz] of [[-88, 0.6, 1.4, 0.5], [-58, 1.2, 1.0, 0.4], [-28, 0.3, 1.8, 0.7], [-24, -2.2, 0.8, 0.4], [4, 1.1, 1.1, 0.4],
    [22, -0.4, 1.5, 0.6], [44, 1.3, 1.2, 0.4], [66, 0.2, 0.9, 0.35], [98, 0.4, 2.4, 1.0], [106, -1.6, 1.8, 0.8], [112, 1.0, 2.0, 0.7], [-103, 0.9, 1.3, 0.6]])
    P.puddle(b, x, 0, z, rx, rz);

  foundation(world, rnd);
  backdropTown(b, rnd);
  school(world, b);
  court(world, b);
  barangay(world, b);
  waterStation(world, b);
  apartment(world, b);
  sariSari(world, b);
  eskinita(world, b);
  stairBase(world, b);
  tiangge(world, b);
  laundry(world, b);
  floodedRuins(world, b);
  undergroundEntrance(world, b);
  foreground(world, b, rnd);

  world.addArea({ id: 'daanan', name: 'Daanang Ilalim (Pasukan)', level: 'ibaba', x0: -121, x1: -101, y0: -1, y1: 6 });
  world.addArea({ id: 'paaralan', name: 'Lumang Paaralan', level: 'ibaba', x0: -101, x1: -72, y0: -1, y1: 8, cam: { dist: 16.5 } });
  world.addArea({ id: 'court', name: 'Barangay Court', level: 'ibaba', x0: -72, x1: -51, y0: -1, y1: 8, cam: { dist: 17, height: 4.2 } });
  world.addArea({ id: 'barangay', name: 'Sentro ng Komunidad', level: 'ibaba', x0: -51, x1: -34, y0: -1, y1: 8 });
  world.addArea({ id: 'igiban', name: 'Igiban ng Bayan', level: 'ibaba', x0: -34, x1: -21, y0: -1, y1: 8 });
  world.addArea({ id: 'apartment', name: 'Apartment ng mga Dela Cruz', level: 'ibaba', x0: -21, x1: -3, y0: -1, y1: 8 });
  world.addArea({ id: 'sarisari', name: "Aling Nena's Sari-Sari", level: 'ibaba', x0: -3, x1: 12, y0: -1, y1: 8 });
  world.addArea({ id: 'eskinita', name: 'Eskinita ni Mang Kulas', level: 'ibaba', x0: 12, x1: 29, y0: -1, y1: 8 });
  world.addArea({ id: 'hagdan_ibaba', name: 'Paanan ng Hagdan', level: 'ibaba', x0: 29, x1: 51, y0: -1, y1: 8, cam: { dist: 18, height: 4.4, look: 2.4 } });
  world.addArea({ id: 'tiangge', name: 'Tiangge at Paradahan', level: 'ibaba', x0: 51, x1: 72, y0: -1, y1: 8 });
  world.addArea({ id: 'labahan', name: 'Labahan', level: 'ibaba', x0: 72, x1: 93, y0: -1, y1: 8 });
  world.addArea({ id: 'baha', name: 'Bahang Guho', level: 'ibaba', x0: 93, x1: 121, y0: -1, y1: 8 });

  world.addDepthZone({ x0: -70, x1: -53, y: 0, zMin: -6, zMax: 0.6 });
  world.addDepthZone({ x0: 13, x1: 27, y: 0, zMin: -3.8, zMax: 0.6 });
  world.addDepthZone({ x0: 96, x1: 118, y: 0, zMin: -4.5, zMax: 0.8 });
  world.addDepthZone({ x0: -32, x1: -24, y: 0, zMin: -3, zMax: 0.6 });
}

/** The earth the district stands on, seen in cross-section. Fades when underground. */
function foundation(world, rnd) {
  const group = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const fb = new Builder(group, data);
  const soil = mat('concrete_dirty', '#8a8076');
  const bed = mat('soil', '#d8c2a8');
  fb.block(-122, 122, -5.2, -1.4, 1.2, 2.3, soil, { shadow: false });
  fb.block(-122, 122, -16, -5.2, 1.0, 2.2, bed, { shadow: false });
  fb.block(-122, 122, -1.55, -1.38, 2.25, 2.45, mat('concrete', '#6a665e'), { shadow: false });
  for (let x = -120; x < 122; x += 2.6 + rnd() * 3) {
    const y = -2 - rnd() * 6;
    fb.box(x, y, 2.3, 0.4 + rnd(), 0.25 + rnd() * 0.5, 0.1, mat('rust', rnd() < 0.5 ? '#6a5446' : '#55504a'), { rz: rnd() * 0.5 - 0.25, shadow: false });
  }
  for (const y of [-2.4, -3.9]) {
    for (let x = -122; x < 122; x += 31) {
      fb.cyl(x + 14, y, 2.35, 0.13, 0.13, 24 + rnd() * 6, mat('metal', '#5c6064'), { rz: Math.PI / 2, seg: 8, shadow: false });
      fb.cyl(x + 3, y, 2.35, 0.2, 0.2, 0.3, mat('rust', '#8a6248'), { rz: Math.PI / 2, seg: 8, shadow: false });
    }
  }
  fb.finalize();
  group.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.transparent = true;
    }
  });
  world.groups.get('ibaba').root.add(group);
  world.addFacade({ group, min: 0, test: (p) => p.y < -2.2 && p.x < -14 });
}

function backdropTown(b, rnd) {
  const tones = ['#77746d', '#6b6a66', '#807a70', '#5f605f', '#888379'];
  for (let layer = 0; layer < 2; layer++) {
    let x = -126;
    const z = layer ? -26 : -14.5;
    while (x < 122) {
      const w = 3.5 + rnd() * (layer ? 7 : 5);
      const h = (layer ? 7 : 4) + rnd() * (layer ? 9 : 5);
      const wall = mat(rnd() < 0.35 ? 'chb' : rnd() < 0.5 ? 'concrete_dirty' : 'painted', tones[Math.floor(rnd() * tones.length)]);
      // extend deep below the street so the skyline never floats over the void
      // when seen from Gitna, Tuktok or the apex
      b.block(x, x + w - 0.25, -70, h, z - 3, z, wall, { shadow: layer === 0 });
      const floors = Math.floor(h / 2.3);
      for (let f = 0; f < floors; f++)
        for (let wx = x + 0.7; wx < x + w - 0.9; wx += 1.35) {
          const lit = rnd() < (layer ? 0.07 : 0.1);
          b.box(wx, 1.4 + f * 2.3, z + 0.02, 0.65, 0.8, 0.03, lit ? glow('#e9c27f', 0.55) : mat('grain', '#1c2023'), { shadow: false });
        }
      if (rnd() < 0.55) P.yeroRoof(b, x, x + w - 0.25, h, z - 3, z, { color: rnd() < 0.5 ? '#a8a8a8' : '#b08a6f' });
      else {
        b.cyl(x + w * 0.3, h + 0.6, z - 1.5, 0.55, 0.55, 1.1, mat('metal', '#8c9297'), { seg: 8, shadow: false });
      }
      x += w + rnd() * 0.4;
    }
  }
}

function school(world, b) {
  const wall = mat('painted', '#9b948a');
  // main two-storey wing with broken windows
  b.block(-100, -86, 0, 7.4, -9, -6, wall);
  for (let f = 0; f < 2; f++)
    for (let x = -98.8; x < -86.5; x += 2.1) {
      P.windowUnit(b, x, 1.9 + f * 3.4, -5.96, 1.3, 1.5, { grill: Math.abs(x + 92) > 2, frame: '#8d857a' });
      if ((x * 7 + f) % 3 === 0) b.box(x + 0.2, 1.9 + f * 3.4, -5.82, 0.06, 1.7, 0.02, mat('grain', '#c9c2b2'), { rz: 0.7, shadow: false });
    }
  b.block(-100.2, -85.8, 3.5, 3.8, -6.4, -5.6, mat('concrete', '#8a867e'));
  b.block(-100.2, -85.8, 7.4, 7.7, -9.1, -5.7, mat('concrete', '#77736b'));
  b.sign(-93, 7.05, -5.55, 'PAARALANG ELEMENTARYA NG IBABA', { h: 0.55, rz: -0.035, bg: '#d9d2be', size: 18 });
  P.graffiti(b, -96.4, 2.6, -5.9, 'BAKIT SILA LANG?', { h: 0.55, color: '#cfc7b6' });
  // flagpole without a flag
  b.cyl(-97.5, 3.2, -3.4, 0.05, 0.07, 6.4, mat('metal', '#9aa0a4'), { seg: 6 });
  P.rubble(b, -84.5, 0, -3.8, 2.6, 4);
  b.lamp(-91, 3.4, -4.6, '#b8c4d8', 6, 8, { flicker: true });

  // rotating classroom wing ("Kapag umikot ang gusali, ang pader ay magiging sahig")
  const group = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const mb = new Builder(group, data);
  const half = 3;
  mb.block(-half, half, -half, half, -2.2, -2.0, mat('painted', '#a39a8c'));
  mb.block(-half, half, -half, half, -0.2, 0.0, mat('painted', '#b0a596'));
  mb.block(-half, -half + 0.3, -half, half, -2, -0.2, mat('painted', '#8e877b'));
  mb.block(half - 0.3, half, -half, half, -2, -0.2, mat('painted', '#8e877b'));
  mb.block(-half, half, half - 0.3, half, -2, -0.2, mat('concrete', '#7a766e'));
  mb.block(-half, half, -half, -half + 0.3, -2, -0.2, mat('concrete', '#7a766e'));
  // blackboard triangle and windows painted on the front face
  P.windowUnit(mb, 0.7, -0.8, 0.01, 1.2, 1.1, { grill: true, frame: '#8d857a' });
  P.windowUnit(mb, 0.7, 1.3, 0.01, 1.2, 1.1, { grill: true, frame: '#8d857a' });
  // the classroom door lies sideways, high up, until the wing turns
  mb.box(-1.9, 0.6, 0.03, 2.3, 1.15, 0.05, mat('wood', '#6f4a33'));
  mb.box(-1.9, 0.6, 0.07, 2.0, 0.85, 0.02, mat('wood', '#c49a76'));
  mb.sphere(-1.9, 0.25, 0.1, 0.08, mat('metal', '#d0b97a'));
  mb.sign(-0.5, 0.6, 0.04, 'SILID 6-B', { h: 0.42, rz: -Math.PI / 2, bg: '#e6dfcc' });
  mb.sign(0, -2.45, 0.04, '▲ ANG HAGDAN AY PAG-ASA ▲', { h: 0.36, bg: '#2e3a30', fg: '#d9e3d0', border: '#8a6a52' });
  mb.finalize();
  world.addModule({
    id: 'school_wing', group, pivot: [-78.6, 3.05, -3.1], angles: [0, Math.PI / 2], level: 'ibaba',
    solids: [[], []],
  });
  // frame holding the rotating wing
  for (const x of [-82.2, -75.0]) b.cyl(x, 3.4, -5.6, 0.22, 0.22, 6.8, mat('rust', '#7f6353'), { seg: 8 });
  b.cyl(-78.6, 3.05, -5.4, 0.45, 0.45, 0.5, mat('rust', '#9a6b4e'), { rx: Math.PI / 2, seg: 10 });

  lever(b, -83.6, 0, -1.9);
  world.addInteractable({
    id: 'school_lever', x: -83.6, y: 0, z: 0, r: 1.0,
    prompt: (game) => (game.inventory.has('susi_ikot') ? 'Pihitin ang pihitan ng ikot' : 'Lumang pihitan (kulang ng susi)'),
    onUse: (game) => game.story.useSchoolLever(),
  });
  // classroom door appears at street level only after the wing turns
  world.addInteractable({
    id: 'classroom_door', x: -79.2, y: 0, z: 0, r: 1.1, door: 'in',
    prompt: () => 'Pumasok sa Silid 6-B',
    visible: (game) => game.world.moduleState('school_wing') === 1 && !game.world.modules.get('school_wing').anim && game.player.pos.z > -1.5,
    onUse: (game) => game.story.enterClassroom(),
  });
  // ground-floor corridor (the Naiwan's home)
  P.room(world, b, {
    id: 'pasilyo', x0: -98.7, x1: -84.3, y: 0, zFront: -3.0, zBack: -5.7, h: 3.3, doorX: -90, facadeHeight: 3.4,
    floor: mat('checker', '#8d857a'), wall: mat('painted', '#8e877b'), facadeWall: mat('painted', '#9b948a'), windowsAt: [], doorColor: '#4d433a',
    facadeExtra: (fb) => {
      for (const x of [-97.4, -95, -92.6, -87.6, -85.6]) P.windowUnit(fb, x, 1.75, -2.97, 1.2, 1.3, { frame: '#8d857a', grill: true });
      fb.box(-90.2, 1.2, -2.86, 1.5, 0.14, 0.05, mat('wood', '#6d5d4a'), { rz: 0.45, shadow: false });
      P.graffiti(fb, -86.6, 2.85, -2.96, 'HUWAG PUMASOK', { h: 0.34, color: '#d8d0c0' });
    },
  });
  doorway(world, { id: 'school_corridor', x: -90, y: 0, label: 'Lumang Pasilyo', inZ: -4.2, locked: null });
  world.addArea({ id: 'pasilyo', name: 'Pasilyo ng Paaralan', level: 'ibaba', x0: -99, x1: -84, y0: -1, y1: 4, zMax: -2.5, cam: { dist: 13, height: 2.8 }, interior: true, dangerous: true });
  for (const x of [-96, -87]) P.chair(b, x, 0, -5.1, '#6a5a49', 0.3);
  P.table(b, -94.5, 0, -5.2, 1.4, 0.6, '#6a5a49');
  P.cabinet(b, -86, 0, -5.45, '#5a4a3a');
  b.lamp(-92, 3.0, -4.3, '#9fb8c8', 3.5, 7, { flicker: true });
  world.addInteractable({ id: 'hide_school', x: -86, y: 0, z: -4.2, r: 1.1, hide: true, visible: (game) => game.player.pos.z < -2, prompt: () => 'Magtago sa aparador', onUse: (game) => game.stealth.toggleHide(-86, -5.1) });
}

function court(world, b) {
  b.block(-70, -52.5, 0.0, 0.012, -7.5, 1.5, mat('concrete', '#8b8982'), { shadow: false });
  const line = mat('painted_clean', '#d8d4c8');
  b.block(-69.6, -52.9, 0.012, 0.016, -7.2, -7.08, line, { shadow: false });
  b.block(-69.6, -52.9, 0.012, 0.016, 1.18, 1.3, line, { shadow: false });
  b.block(-61.3, -61.18, 0.012, 0.016, -7.2, 1.3, line, { shadow: false });
  b.add(new THREE.RingGeometry(1.6, 1.72, 28), line, -61.25, 0.02, -2.9, { rx: -Math.PI / 2, shadow: false });
  // hoop with a plywood backboard, tilted and damaged
  b.cyl(-69.2, 1.8, -3, 0.1, 0.12, 3.6, mat('rust', '#8d6b55'), { seg: 8 });
  b.box(-68.9, 3.8, -3, 0.08, 1.1, 1.6, mat('wood', '#b0a089'), { rz: 0.06 });
  b.box(-68.84, 3.72, -3, 0.02, 0.45, 0.6, mat('painted_clean', '#c2533f'), { shadow: false });
  b.add(new THREE.TorusGeometry(0.34, 0.035, 6, 16), mat('rust', '#c26a3a'), -68.5, 3.45, -3, { rx: Math.PI / 2 + 0.25, rz: -0.2 });
  // chain-link fence and bleachers behind
  for (let x = -70; x <= -52; x += 1.5) b.box(x, 1.5, -8.2, 0.07, 3, 0.07, mat('metal', '#6c7074'), { shadow: false });
  for (let y = 0.4; y <= 3; y += 0.45) b.box(-61, y, -8.2, 18, 0.025, 0.02, mat('metal', '#73777b'), { shadow: false });
  for (let i = 0; i < 3; i++) b.block(-66, -56, i * 0.35, i * 0.35 + 0.35, -7.9 - i * 0.02, -7.4 - i * 0.4, mat('concrete', '#96938b'));
  P.banderitas(b, -72, -50, 6.2, -2.8, ['#cf5a4f', '#e3b449', '#5c92c4', '#6aae72']);
  P.banderitas(b, -70, -52, 5.6, -6.8);
  b.sign(-61, 3.55, -8.1, ['BARANGAY 3-IBABA', 'LARO PARA SA LAHAT'], { h: 0.95, bg: '#e6e0cc' });
  P.streetLamp(world, b, -53, 0, -7, { color: '#f0e0b0', flicker: true, h: 5.5 });
  P.bench(b, -63, 0, -6.6);
  P.drum(b, -52.8, 0, -5.8, '#6b7178');
}

function barangay(world, b) {
  room(world, b);
  b.sign(-42, 4.25, -2.16, ['BARANGAY HALL', 'SENTRO NG KOMUNIDAD'], { h: 0.9, bg: '#d8e2e8', fg: '#1f3a5a' });
  P.yeroRoof(b, -50, -34, 4.55, -7, -2.2, { color: '#8fa7b8' });
  // kitchen and long table inside
  P.kitchen(b, -47.3, 0, -6.4);
  P.table(b, -40.5, 0, -5.4, 2.8, 0.9, '#8a6a52');
  for (const x of [-41.6, -40.4, -39.2]) P.monobloc(b, x, 0, -6.2, '#c8d5de');
  b.box(-37.2, 1.9, -6.95, 2.2, 1.3, 0.06, mat('wood', '#b08a64'));
  for (let i = 0; i < 7; i++) b.box(-38 + (i % 4) * 0.55, 2.2 - Math.floor(i / 4) * 0.55, -6.9, 0.38, 0.42, 0.01, mat('painted_clean', ['#efe9da', '#f5e3a3', '#cfe3f0'][i % 3]), { rz: (i % 3 - 1) * 0.08, shadow: false });
  P.filingCabinet(b, -35.2, 0, -6.6, '#7d7a70');
  P.fluorescent(world, b, -42, 3.45, -5, { intensity: 10, range: 8 });
  for (const [x, c] of [[-49, '#c94f4f'], [-48.3, '#e8c17a']]) b.cyl(x, 0.4, -3.2, 0.3, 0.25, 0.8, mat('painted_clean', c), { seg: 10 });
  P.paintCanPlant(b, -49.2, 0, -1.9, 7);
  P.paintCanPlant(b, -35, 0, -1.9, 8);

  function room(w, bb) {
    P.room(w, bb, {
      id: 'barangay', x0: -50, x1: -34, y: 0, doorX: -44, wall: mat('painted', '#a7b3ac'), facadeWall: mat('painted', '#8fa39a'),
      floor: mat('tile', '#aaa59a'), h: 3.7, facadeHeight: 4.55, windowsAt: [-47.4, -40.2, -36.8], doorColor: '#3f5d57',
      facadeExtra: (fb) => {
        fb.box(-42, 3.55, -2.05, 15.6, 0.18, 0.5, mat('painted_clean', '#cfc6b3'));
      },
    });
    doorway(w, { id: 'barangay', x: -44, y: 0, label: 'Barangay Hall' });
    w.addArea({ id: 'barangay_loob', name: 'Loob ng Barangay Hall', level: 'ibaba', x0: -50, x1: -34, y0: -1, y1: 4, zMax: -2.5, cam: { dist: 13, height: 2.9 }, interior: true });
  }
}

function waterStation(world, b) {
  b.block(-33, -22.5, 0.0, 0.03, -4.6, -2.0, mat('tile', '#8e959a'), { shadow: false });
  // hand pump
  b.box(-29.2, 0.25, -2.6, 0.9, 0.5, 0.9, mat('concrete', '#8a877f'));
  b.cyl(-29.2, 1.05, -2.6, 0.13, 0.16, 1.1, mat('rust', '#7f6a5b'), { seg: 9 });
  b.box(-28.8, 1.55, -2.6, 0.9, 0.08, 0.1, mat('rust', '#96705a'), { rz: 0.35 });
  b.box(-29.55, 1.35, -2.6, 0.45, 0.1, 0.1, mat('rust', '#96705a'), { rz: -0.2 });
  P.drum(b, -31.8, 0, -3.6, '#40608a');
  P.drum(b, -30.9, 0, -3.9, '#40608a');
  P.drum(b, -24.6, 0, -3.8, '#8a4a40');
  for (let i = 0; i < 6; i++) P.timba(b, -27.6 + i * 0.62, 0, -3.2 + (i % 2) * 0.35, ['#b84c3e', '#3d6c9e', '#b8a23e', '#4f8a5c'][i % 4]);
  b.sign(-27.5, 2.85, -4.6, ['IGIBAN NG BAYAN', '₱5 BAWAT BALDE'], { h: 0.85, bg: '#d5e6ee', fg: '#0f3650' });
  for (const x of [-29.8, -25.2]) b.box(x, 1.4, -4.65, 0.09, 2.8, 0.09, mat('wood', '#75604d'));
  P.yeroRoof(b, -30.6, -24.4, 3.35, -5.2, -3.9, { color: '#9fb0b8' });
  P.puddle(b, -28.4, 0.02, -2.4, 1.1, 0.6);
  P.paintCanPlant(b, -23, 0, -2.6, 9);
  P.streetLamp(world, b, -33, 0, -3.6, { broken: true });
}

function apartment(world, b) {
  // two upper floors over the Dela Cruz home
  const wall = mat('painted', '#a7a195');
  b.block(-20, -4, 3.9, 10.2, -7, -2.4, wall);
  for (let f = 0; f < 2; f++)
    for (let x = -18.2; x < -5; x += 2.55) {
      P.windowUnit(b, x, 5.3 + f * 3, -2.38, 1.2, 1.2, { lit: (x + f * 3) % 7 > 4.6 || (f === 1 && x > -9), curtain: (x * 2) % 3 === 0 ? '#7d5a50' : null });
    }
  for (const y of [3.95, 6.95]) {
    b.block(-20.2, -3.8, y, y + 0.18, -2.4, -1.5, mat('concrete', '#8b877e'));
    for (let x = -20; x <= -4; x += 0.4) b.box(x, y + 0.6, -1.55, 0.035, 0.85, 0.035, mat('rust', '#8e705d'), { shadow: false });
    b.box(-12, y + 1.03, -1.55, 16.2, 0.06, 0.06, mat('rust', '#8e705d'), { shadow: false });
  }
  P.sampayan(b, -19, -12, 8.6, -1.6, 12);
  P.sampayan(b, -10, -4.5, 5.6, -1.6, 17);
  b.block(-20.2, -3.8, 10.2, 10.5, -7.2, -2.2, mat('concrete', '#77736b'));
  for (let i = 0; i < 5; i++) b.box(-19 + i * 3.4, 11, -3, 0.05, 0.9, 0.05, mat('rust', '#70503e'), { rz: (i % 2 - 0.5) * 0.25 });
  b.sign(-7.4, 3.45, -2.16, 'ROOM FOR RENT · NO PETS · BAYAD MUNA', { h: 0.34, bg: '#e8e0c6', size: 14 });

  P.room(world, b, {
    id: 'bahay', x0: -20, x1: -4, y: 0, zFront: -2.4, doorX: -7, h: 3.9, wall: mat('painted', '#b4a48f'),
    floor: mat('parquet', '#b7a893'), facadeWall: wall, facadeHeight: 3.9, windowsAt: [-16.4, -11.6], doorColor: '#6f4a33',
    facadeExtra: (fb) => {
      fb.box(-12, 3.05, -1.85, 16.2, 0.1, 1.0, mat('painted', '#6f665a'), { rx: 0.5 });
    },
  });
  doorway(world, { id: 'bahay', x: -7, y: 0, label: 'Bahay Namin' });
  world.addArea({ id: 'bahay', name: 'Bahay ng mga Dela Cruz', level: 'ibaba', x0: -20, x1: -4, y0: -1, y1: 4, zMax: -2.5, cam: { dist: 12.5, height: 2.9, look: 1.45 }, interior: true, safe: true });

  // the player's sleeping corner
  P.bed(b, -17.7, 0, -6.1, { blanket: '#56687c' });
  P.photoFrame(b, -15.6, 2.3, -6.95, '#5a4a40');
  calendarAndShelf(b);
  P.table(b, -14.3, 0, -6.3, 1.3, 0.8, '#8a6a52');
  P.radio(b, -14.5, 0.82, -6.3);
  P.monobloc(b, -13.1, 0, -5.9, '#b0c4b1');
  // Nanay and Bea's side with a curtain divider
  P.bed(b, -10.2, 0, -6.2, { blanket: '#8a5a5a', w: 1.9 });
  b.box(-11.55, 2.05, -6.0, 0.06, 2.0, 1.6, mat('grain', '#8d7a6a'));
  b.line(-11.55, 3.08, -6.9, -11.55, 3.08, -2.6, 0.04, mat('metal', '#888888'));
  P.cabinet(b, -5.0, 0, -6.6);
  P.electricFan(b, -8.4, 0, -6.5);
  P.altar(b, -8.3, 2.15, -7.0);
  P.kitchen(b, -18.4, 0, -3.9 - 0.4);
  // Bea's drawings on the wall
  b.sign(-9.6, 2.25, -6.96, '☼ ✿ ▲', { h: 0.45, bg: '#f2eee0', size: 22 });
  b.sign(-10.6, 2.05, -6.95, 'AKO SI BEA', { h: 0.28, bg: '#f6e7b8', size: 16 });
  b.lamp(-12, 3.2, -4.6, '#ffd9a0', 11, 9, { flicker: false });
  b.box(-12, 3.6, -4.6, 0.02, 0.5, 0.02, mat('grain', '#222222'), { shadow: false });
  b.sphere(-12, 3.32, -4.6, 0.09, glow('#ffe2ae', 1.7), { seg: 8, shadow: false });

  world.addInteractable({
    id: 'kama', x: -17.2, y: 0, z: -4, r: 1.3,
    prompt: () => 'Magpahinga (matulog)', visible: (game) => game.player.pos.z < -1.5,
    onUse: (game) => game.story.trySleep('bahay'),
  });
  world.addInteractable({
    id: 'radyo_bahay', x: -14.4, y: 0, z: -4, r: 1.0,
    prompt: () => 'Buksan ang radyo', visible: (game) => game.player.pos.z < -1.5,
    onUse: (game) => game.story.homeRadio(),
  });
  world.addInteractable({
    id: 'litrato', x: -15.7, y: 0, z: -4, r: 0.6,
    prompt: () => 'Tingnan ang litrato', visible: (game) => game.player.pos.z < -1.5,
    onUse: (game) => game.story.lookAtPhoto(),
  });
  world.addInteractable({ id: 'hide_home', x: -5, y: 0, z: -4, r: 0.9, hide: true, prompt: () => 'Magtago sa aparador', visible: (game) => game.player.pos.z < -1.5, onUse: (game) => game.stealth.toggleHide(-5, -6.2) });

  function calendarAndShelf(bb) {
    P.calendar(bb, -12.9, 2.15, -6.96);
    bb.box(-16.8, 2.4, -6.85, 1.5, 0.06, 0.3, mat('wood', '#8a6a52'));
    for (let i = 0; i < 5; i++) bb.box(-17.35 + i * 0.26, 2.62, -6.85, 0.14, 0.36 + (i % 2) * 0.06, 0.2, mat('painted_clean', ['#7a2f2f', '#2f4f7a', '#557a3a', '#7a6a2f'][i % 4]), { shadow: false });
  }
}

function sariSari(world, b) {
  const wall = mat('chb', '#a9a49a');
  b.block(-1, 10, 0, 4.2, -7, -4.6, wall);
  b.block(-1, 0, 0, 4.2, -4.6, -2.6, wall);
  b.block(9, 10, 0, 4.2, -4.6, -2.6, wall);
  b.block(0, 9, 3.1, 4.2, -2.9, -2.6, wall);
  b.block(0, 9, 0, 1.1, -2.9, -2.6, mat('painted', '#7a8f7a'));
  b.block(-0.1, 9.1, 1.1, 1.2, -2.95, -2.35, mat('wood', '#8a6a52'));
  // the grille that keeps the goods safe
  const grill = mat('painted_clean', '#4e7a58');
  for (let x = 0.25; x < 9; x += 0.34) if (x < 3.6 || x > 5.4) b.box(x, 2.15, -2.7, 0.035, 1.9, 0.035, grill, { shadow: false });
  for (let y = 1.6; y <= 3.0; y += 0.45) b.box(4.5, y, -2.7, 9, 0.03, 0.03, grill, { shadow: false });
  // shelves full of sachets
  const colors = ['#d8362f', '#f2b51d', '#2f7ed8', '#3fa34d', '#e36bab', '#ffffff', '#8a4fc7', '#f37a1f'];
  const rnd = seeded(77);
  for (let s = 0; s < 4; s++) {
    b.block(0.2, 8.8, 0.9 + s * 0.6, 0.94 + s * 0.6, -4.55, -4.15, mat('wood', '#7a5f48'), { shadow: false });
    for (let x = 0.4; x < 8.6; x += 0.2 + rnd() * 0.12) {
      if (rnd() < 0.2) continue;
      const c = colors[Math.floor(rnd() * colors.length)];
      if (rnd() < 0.35) b.cyl(x, 1.1 + s * 0.6, -4.3, 0.08, 0.08, 0.28, mat('painted_clean', c), { seg: 7, shadow: false });
      else b.box(x, 1.08 + s * 0.6, -4.35, 0.14, 0.24 + rnd() * 0.1, 0.12, mat('painted_clean', c), { shadow: false });
    }
  }
  // hanging sachet strips
  for (let x = 0.8; x < 8.6; x += 0.75) for (let i = 0; i < 6; i++) b.box(x, 2.95 - i * 0.14, -2.75, 0.14, 0.11, 0.03, mat('painted_clean', colors[(Math.floor(x * 3) + 1) % colors.length]), { shadow: false });
  b.sign(4.5, 3.62, -2.55, ["NENA'S SARI-SARI STORE", 'MAY LOAD · YELO · ICE CANDY'], { h: 0.92, bg: '#c8362c', fg: '#ffffff', border: '#f5d547', stripe: '#f5d547' });
  b.sign(7.6, 0.6, -2.55, 'BAWAL UMUTANG (PERO SIGE)', { h: 0.3, bg: '#f4f0e2', size: 14 });
  P.yeroRoof(b, -1, 10, 4.2, -7, -2.4, { color: '#c4b4a0' });
  b.box(4.5, 3.05, -2.1, 10, 0.06, 1.2, mat('yero', '#b06a54'), { rx: 0.22 });
  P.radio(b, 8.1, 1.2, -2.6, '#70584a');
  P.bench(b, 1.6, 0, -1.7, 2.6);
  P.monobloc(b, 7.6, 0, -1.8, '#c9584a');
  P.poster(b, -0.5, 2.25, -2.56, ['ANGAT TAYO!', 'MONTEMAYOR', 'PARA SA TUKTOK'], { h: 1.3 });
  P.poster(b, 9.55, 2.1, -2.56, ['HANAP TRABAHO?', 'SANDIGAN', 'MANPOWER · GITNA'], { h: 1.05, bg: '#d5e4f0', fg: '#0d2f55' });
  b.lamp(4.5, 3.0, -2.2, '#fff0c8', 12, 9);
  b.box(4.5, 2.95, -3.0, 0.9, 0.07, 0.1, glow('#fff3d0', 1.3), { shadow: false });
  world.emitterSpots = world.emitterSpots || [];
  world.emitterSpots.push({ name: 'kundiman', x: 8.1, y: 1.3, volume: 0.28, range: 11, level: 'ibaba' });
}

function eskinita(world, b) {
  const rnd = seeded(5);
  // shanties: stacked, patched, roofs weighed down
  const houses = [
    [10.4, 14.6, 3.4, -5.4, 'yero', '#9a8b7b'],
    [14.8, 19.6, 4.1, -5.9, 'chb', '#a19c92'],
    [24.8, 28.8, 4.6, -5.6, 'yero', '#a7846c'],
  ];
  for (const [x0, x1, h, z, tex, color] of houses) {
    b.block(x0, x1, 0, h, z - 3, z, mat(tex, color));
    P.windowUnit(b, x0 + 1.1, 1.7, z + 0.02, 0.9, 0.8, { lit: rnd() < 0.4, grill: true, litColor: '#d8b06a' });
    P.doorPanel(b, x1 - 1.1, 0, z + 0.02, { w: 0.9, h: 2.0, color: '#5d4b3d' });
    P.yeroRoof(b, x0, x1, h, z - 3, z, { color: rnd() < 0.5 ? '#bfae98' : '#a7a7a7' });
    if (h > 3.8) P.windowUnit(b, x0 + 1.6, h - 0.8, z + 0.03, 0.8, 0.6, { lit: rnd() < 0.3, grill: false });
    for (let i = 0; i < 3; i++) b.box(x0 + 0.4 + rnd() * (x1 - x0 - 0.8), rnd() * h, z + 0.04, 0.6, 0.5, 0.02, mat(rnd() < 0.5 ? 'yero' : 'wood', '#9d8f80'), { rz: (rnd() - 0.5) * 0.15, shadow: false });
  }
  P.wires(b, 9, 30, 6.4, -2.0, 7, 21);
  P.streetLamp(world, b, 11.8, 0, -4.9, { color: '#ffb46a', h: 4.4 });
  b.sign(11.9, 2.7, -5.34, ['ESKINITA →', 'TULOY ANG DAAN'], { h: 0.5, bg: '#f4eed8', fg: '#1f2a44' });
  P.sampayan(b, 14.6, 20, 3.5, -5.0, 3);
  P.fishballCart(b, 24.6, 0, -2.4);
  // Mang Kulas' corner: stool, radio, crate
  P.crate(b, 17.2, 0, -2.5, 0.55);
  P.radio(b, 17.25, 0.55, -2.45, '#6a3f30');
  P.drum(b, 11.6, 0, -4.6, '#5f6b60');
  P.paintCanPlant(b, 13.3, 0, -4.6, 3);
  P.paintCanPlant(b, 20.2, 0, -4.4, 4);
  P.trashPile(b, 28.2, 0, -4.2, 2);
  P.streetLamp(world, b, 22.6, 0, -4.4, { color: '#ffb46a', flicker: true, h: 4.2 });
  b.sign(14.9, 2.95, -5.85, 'BAWAL UMIHI DITO!', { h: 0.36, bg: '#e9e3d1', fg: '#a11' });
  P.graffiti(b, 26.9, 3.3, -5.55, '▲ KUMAKAIN ITO ▲', { h: 0.42, color: '#d8d0c0' });
  world.emitterSpots = world.emitterSpots || [];
  world.emitterSpots.push({ name: 'static', x: 17.3, y: 0.8, volume: 0.25, range: 7, level: 'ibaba', tag: 'radio_kulas' });

  // the tilted house: its door only reaches the ground once the triangle turns
  const group = new THREE.Group();
  const data = { solids: [], lamps: [] };
  const mb = new Builder(group, data);
  mb.block(-1.95, 1.95, -1.95, 1.95, -1.8, 0, mat('painted', '#93857a'));
  P.windowUnit(mb, -0.8, -0.8, 0.02, 0.8, 0.8, { lit: true, grill: true, litColor: '#c9a36a' });
  mb.box(0.95, 0.6, 0.04, 1.9, 0.9, 0.05, mat('wood', '#4c3a2c'));
  mb.box(0.9, 0.9, 0.08, 0.2, 0.05, 0.02, mat('metal', '#d0b97a'));
  mb.sign(-0.3, 0.6, 0.04, 'PAUPAHAN', { h: 0.34, rz: Math.PI / 2 });
  mb.finalize();
  world.addModule({ id: 'tilted_house', group, pivot: [22.2, 2.02, -5.3], angles: [0, -Math.PI / 2], level: 'ibaba' });
  world.addInteractable({
    id: 'tilted_door', x: 22.8, y: 0, z: -3, r: 1.0, door: 'in',
    prompt: (game) => (game.world.moduleState('tilted_house') === 1 ? 'Pumasok sa nakatagilid na bahay' : 'Pinto sa itaas ng pader (hindi abot)'),
    visible: (game) => game.player.pos.z < -0.8,
    onUse: (game) => game.story.useTiltedHouse(),
  });
  b.cyl(22.2, 2.0, -7.4, 0.25, 0.25, 0.8, mat('rust', '#7f6353'), { rx: Math.PI / 2, seg: 8 });
  for (const x of [19.9, 24.5]) b.box(x, 2.2, -7.6, 0.18, 4.4, 0.18, mat('rust', '#70503e'));
}

function stairBase(world, b) {
  const concrete = mat('concrete', '#96928a');
  // great columns that carry the staircase
  for (const x of [30.6, 49.4]) b.cyl(x, 13.5, -4.6, 0.75, 0.9, 27, concrete, { seg: 12 });
  // guard post — a real room with an open doorway, Dodong inside it
  b.block(29.4, 31.8, 0, 2.6, -4.2, -3.9, mat('painted', '#8c9296'));
  b.block(29.4, 29.7, 0, 2.6, -4.2, -2.8, mat('painted', '#8c9296'));
  b.block(31.5, 31.8, 0, 2.6, -4.2, -2.8, mat('painted', '#8c9296'));
  b.block(29.7, 30.1, 0, 2.6, -3.1, -2.8, mat('painted', '#8c9296'));
  b.block(31.1, 31.5, 0, 2.6, -3.1, -2.8, mat('painted', '#8c9296'));
  b.block(30.1, 31.1, 2.15, 2.6, -3.1, -2.8, mat('painted', '#8c9296'));
  P.windowUnit(b, 29.75, 1.5, -2.78, 0.55, 0.8, { lit: true, grill: false, litColor: '#cfe6ff' });
  P.yeroRoof(b, 29.4, 31.8, 2.6, -4.2, -2.8, { color: '#9aa7b0' });
  b.sign(30.6, 2.375, -2.72, 'GUWARDIYA', { h: 0.26, bg: '#1f3a5a', fg: '#fff' });
  // barrier arm and sign
  b.box(32.0, 0.6, -1.7, 0.18, 1.2, 0.18, mat('painted_clean', '#e0c23c'));
  for (let i = 0; i < 6; i++) b.box(32.3 + i * 0.35, 1.15, -1.7, 0.35, 0.1, 0.06, mat('painted_clean', i % 2 ? '#c0392b' : '#f0f0f0'), { shadow: false, rz: 0.35 }) ;
  // mounted in FRONT of the flight so it reads from the street (it used to sit
  // behind the stairs where only its back was visible)
  b.sign(40, 5.2, -1.1, ['▲ GITNA ▲', 'KAILANGAN NG PAHINTULOT'], { h: 1.2, bg: '#f5d547', fg: '#111111', stripe: '#111111' });
  b.box(36.2, 2.9, -1.15, 0.12, 5.8, 0.12, mat('metal', '#6b7075'));
  b.box(43.8, 2.9, -1.15, 0.12, 5.8, 0.12, mat('metal', '#6b7075'));
  // loudspeaker pole
  b.cyl(27.8, 3, -3.6, 0.09, 0.11, 6, mat('metal', '#707478'), { seg: 6 });
  P.loudspeaker(b, 27.8, 5.9, -3.4, -1);
  P.loudspeaker(b, 27.8, 5.9, -3.4, 1);
  P.queueRope(b, 34, 39.6, 0, -1.6);
  P.streetLamp(world, b, 34.5, 0, -4.2, { color: '#e8f0ff', h: 5.6 });
  P.streetLamp(world, b, 48.4, 0, -3.8, { color: '#ffcf8f', h: 4.8, flicker: true });
  P.poster(b, 45.6, 2.2, -4.35, ['SUMUNOD SA ANTAS', 'PARA SA KAPAYAPAAN'], { h: 1.2, bg: '#f0ece0', fg: '#222' });
  P.trashPile(b, 50.2, 0, -3, 5);
  world.emitterSpots = world.emitterSpots || [];
  world.emitterSpots.push({ name: 'buzz', x: 34.5, y: 5.4, volume: 0.35, range: 7, level: 'ibaba' });
}

function tiangge(world, b) {
  P.marketStall(b, 54.4, 0, -3.4, { tarp: '#3d6c9e', goods: 'veg' });
  P.marketStall(b, 57.4, 0, -3.8, { tarp: '#b84c3e', goods: 'cans' });
  P.marketStall(b, 60.4, 0, -3.4, { tarp: '#5a8a4a', goods: 'fruit' });
  b.sign(57.4, 3.2, -4.3, 'TIANGGE · MURA LANG', { h: 0.45, bg: '#f4eed8' });
  P.tricycle(b, 65, 0, -3.0, { color: '#46675a', facing: 1 });
  P.tricycle(b, 68.8, 0, -3.6, { color: '#6d4c48', facing: -1 });
  b.sign(66.8, 3.0, -4.5, ['TRICYCLE', 'PILA DITO'], { h: 0.8, bg: '#2a5d8f', fg: '#fff' });
  b.box(66.8, 1.3, -4.55, 0.08, 2.6, 0.08, mat('metal', '#777777'));
  P.facade(b, { x0: 52, x1: 63, y: 0, z: -6, h: 5.5, wall: mat('painted', '#9e8f80'), seed: 8, lit: 0.3, roof: 'yero' });
  P.facade(b, { x0: 63.4, x1: 71.6, y: 0, z: -6.4, h: 7, wall: mat('chb', '#9d9a92'), floors: 3, seed: 9, lit: 0.18 });
  P.wires(b, 51, 72, 6.6, -2.4, 6, 33);
  P.crate(b, 52.2, 0, -2.6, 0.6, 0.2);
  P.crate(b, 52.4, 0.6, -2.6, 0.45, -0.3);
  P.streetLamp(world, b, 71.4, 0, -3.8, { broken: true });
  world.addInteractable({
    id: 'tindahan_gulay', x: 54.4, y: 0, z: 0, r: 1.4,
    prompt: () => 'Bumili ng gulay sa tiangge', onUse: (game) => game.story.marketStall('ibaba'),
  });
}

function laundry(world, b) {
  P.facade(b, { x0: 73, x1: 83, y: 0, z: -6.2, h: 6, wall: mat('painted', '#8f9a96'), seed: 13, lit: 0.22, roof: 'yero' });
  P.facade(b, { x0: 87.8, x1: 92.8, y: 0, z: -6.2, h: 5, wall: mat('chb', '#96928a'), seed: 14, lit: 0.25 });
  P.sampayan(b, 73.5, 84.6, 2.9, -3.6, 41);
  P.sampayan(b, 74, 82, 4.0, -4.8, 42);
  for (const x of [75, 77.2, 80.5]) {
    b.cyl(x, 0.14, -2.6, 0.48, 0.4, 0.28, mat('painted_clean', '#7c8f9c'), { seg: 12 });
    b.cyl(x, 0.27, -2.6, 0.4, 0.4, 0.02, gloss('water', '#a8c4cc', 90), { seg: 12, shadow: false });
  }
  P.timba(b, 76, 0, -2.5);
  P.puddle(b, 79, 0, -2.0, 1.6, 0.6);
  // the forgotten staircase hides behind this gate
  b.block(84.2, 87.6, 0, 3.4, -5.6, -5.3, mat('yero', '#7b6b60'));
  b.sign(85.9, 2.85, -5.24, 'BAWAL PUMASOK', { h: 0.34, bg: '#d9d2bd', fg: '#7a1f1f' });
  for (const x of [84.3, 87.5]) b.box(x, 8, -5.5, 0.18, 16, 0.18, mat('rust', '#7f6353'));
  ladder(b, 86, 0, 30, -4.4, '#8a6b55');
  world.addNode('f0', 86, 0, 0, 'ibaba');
  world.addNode('f1', 86, 30, 0, 'gitna');
  world.addRail('f0', 'f1', 'ladder', { via: [[86, 0, -4.2], [86, 30, -4.2]], flag: 'secretStairs', group: 'stairs' });
  world.addInteractable({
    id: 'lihim_gate', x: 86, y: 0, z: 0, r: 1.2,
    prompt: (game) => (game.state.flags.secretStairs ? 'Lihim na hagdan (pindutin ang W)' : 'Kinakalawang na tarangkahan'),
    onUse: (game) => game.story.secretGate(),
  });
}

function floodedRuins(world, b) {
  const wall = mat('concrete_dirty', '#8a867d');
  // a building that collapsed during an old rotation
  b.block(94, 101, 0, 3.6, -9.6, -7, wall);
  b.block(95, 99, 3.6, 5.4, -9.4, -7.2, wall, { rz: 0.12 });
  b.block(103, 110, 0, 2.4, -9.6, -7, mat('chb', '#8f8b82'));
  b.box(108.5, 3.2, -7.4, 6, 0.3, 2.6, mat('concrete', '#76726a'), { rz: -0.35 });
  b.block(113, 115.2, 0, 7, -9.5, -7, wall);
  b.block(117.6, 121, 0, 6.4, -9.5, -7, wall);
  b.block(115.2, 117.6, 4.4, 7, -9.5, -7, wall);
  for (let x = 95; x < 110; x += 2.4) b.box(x, 2.4, -6.95, 1.0, 1.1, 0.03, mat('grain', '#0f1214'), { shadow: false });
  P.rubble(b, 97, 0, -5.4, 4, 21);
  P.rubble(b, 110, 0, -5.8, 3, 22);
  P.rubble(b, 118.5, 0, -3.2, 2.6, 23);
  P.puddle(b, 101, 0.01, -3.2, 4, 1.8, '#4b646d');
  P.puddle(b, 109, 0.012, -1.0, 3, 1.4, '#4b646d');
  P.puddle(b, 96, 0.015, 0.8, 2, 0.8, '#4b646d');
  P.drum(b, 104.5, 0, -5.8, '#6a5a4a');
  P.streetLamp(world, b, 95, 0, -5.2, { broken: true });
  P.graffiti(b, 99.6, 1.6, -6.9, 'WALANG NAKAKAABOT', { h: 0.45, color: '#c9c3b6' });
  // a single crack that lets real sunlight in, and the only real flower
  const beam = new THREE.CylinderGeometry(0.35, 1.1, 6.6, 12, 1, true);
  b.add(beam, additive('#fff1c2', 0.09), 116.4, 3.3, -6.2, { shadow: false, receive: false });
  b.lamp(116.4, 2.6, -5.4, '#ffe7a8', 9, 6);
  b.block(115.8, 117.0, 0, 0.14, -6.4, -5.6, mat('soil'));
  for (let i = 0; i < 9; i++) b.box(115.9 + i * 0.12, 0.22 + (i % 3) * 0.04, -6.0 + (i % 2) * 0.12, 0.05, 0.24, 0.04, mat('leaves', '#bfe0b0'), { rz: (i - 4) * 0.12, shadow: false });
  b.box(116.4, 0.45, -5.95, 0.04, 0.55, 0.04, mat('grain', '#3d7a32'), { shadow: false });
  const flower = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff1020' }));
    petal.scale.set(1, 0.6, 0.35);
    const a = (i / 5) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
    petal.rotation.z = a;
    flower.add(petal);
  }
  const pistil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), new THREE.MeshBasicMaterial({ color: '#ffd21f' }));
  pistil.rotation.x = Math.PI / 2;
  pistil.position.z = 0.09;
  flower.add(pistil);
  flower.position.set(116.4, 0.78, -5.9);
  b.root.add(flower);
  world.flower = flower;
  world.addInteractable({
    id: 'gumamela', x: 116.4, y: 0, z: -4.2, r: 1.4,
    prompt: () => 'Tunay na gumamela...', visible: (game) => flower.visible && !game.inventory.has('gumamela') && !game.state.flags.gumamelaGiven,
    onUse: (game) => game.story.pickFlower(),
  });
  world.addArea({ id: 'bitak', name: 'Ang Bitak ng Liwanag', level: 'ibaba', x0: 113, x1: 121, y0: -1, y1: 8, zMax: -2.5, hidden: true });
}

function undergroundEntrance(world, b) {
  const wall = mat('concrete_dirty', '#77736b');
  b.block(-115.4, -115, 0, 1.0, -4.4, -1.6, wall);
  b.block(-101.4, -101, 0, 1.0, -4.4, -1.6, wall);
  b.block(-115.4, -101, 0, 1.0, -4.8, -4.4, wall);
  b.sign(-108, 3.5, -4.5, ['DAANANG ILALIM', 'SARADO'], { h: 1.0, bg: '#cfc6b0', fg: '#3a1a1a' });
  for (const x of [-111.2, -104.8]) b.box(x, 1.75, -4.55, 0.12, 3.5, 0.12, mat('rust', '#7f6353'));
  b.box(-113.6, 0.6, -1.4, 0.1, 1.2, 0.1, mat('painted_clean', '#d8b53a'), { rz: 0.3 });
  stairFlight(b, [-113, 0, -3], [-101.5, -10, -3], { width: 2.4, step: mat('concrete_dirty', '#6b675f'), posts: false });
  world.addNode('u0', -112.6, 0, 0, 'ibaba');
  world.addNode('u1', -101.4, -10, 0, 'under');
  world.addRail('u0', 'u1', 'stair', { via: [[-112.6, 0, -2.6], [-101.8, -10, -2.6]], group: 'ibaba' });
}

function foreground(world, b, rnd) {
  // poles, wires and clutter between camera and street create depth
  for (let x = -96; x < 120; x += 17 + rnd() * 5) {
    if (x > 28 && x < 52) continue;
    P.utilityPole(b, x, -0.4, 4.4, 8.6);
  }
  P.wires(b, -98, -52, 7.8, 4.4, 4, 61);
  P.wires(b, -52, -4, 8.1, 4.4, 4, 62);
  P.wires(b, -4, 28, 7.6, 4.4, 4, 63);
  P.wires(b, 52, 120, 7.9, 4.4, 5, 64);
  for (const x of [-101, -74, -36, 11, 52.5, 72, 93]) P.drum(b, x, -0.9, 3.6, '#4d5560');
  for (let x = -118; x < 122; x += 9 + rnd() * 9) {
    if (Math.abs(x - 40) < 14) continue;
    const h = 0.5 + rnd() * 0.4;
    b.box(x, h / 2 - 0.5, 3.2, 1.4 + rnd(), h, 0.18, mat('chb', '#5e5a52'), { shadow: false });
  }
}
