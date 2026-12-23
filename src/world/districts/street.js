// Street-level interactions the district builder doesn't know about:
// the water pump, garbage cans to scavenge, and the barangay poster.

import { NOTES } from '../../data/notes.js';

export function buildStreet(world) {
  // Igiban ng Bayan — water for the Dela Cruz home
  world.addInteractable({
    id: 'igiban',
    x: -29.2,
    y: 0,
    z: -1.0,
    r: 1.4,
    prompt: (game) => (game.state.waterDay === game.state.day ? 'Igiban ng Bayan — may tubig pa' : 'Igiban ng Bayan — ₱5 kada balde'),
    onUse: async (game) => {
      await game.story.pumpWater();
    },
  });

  // scavenge empty cans for distractions
  const cans = [
    ['can_1', -52.4],
    ['can_2', 44.6],
    ['can_3', 104.2],
  ];
  for (const [id, x] of cans) {
    world.addInteractable({
      id,
      x,
      y: 0,
      z: -1.6,
      r: 1.1,
      prompt: 'Maghanap ng lata sa basura',
      visible: (game) => !game.state.flags[id],
      onUse: (game) => {
        game.state.flags[id] = true;
        game.inventory.add('lata', 2);
        game.audio.play('can', { volume: 0.5 });
      },
    });
  }

  // the barangay notice board
  world.addInteractable({
    id: 'paskil',
    x: -46.2,
    y: 0,
    z: -1.7,
    r: 1.0,
    prompt: 'Basahin ang paskil sa Barangay',
    visible: () => true,
    onUse: async (game) => {
      await game.ui.note(NOTES.barangay.title, NOTES.barangay.body);
      if (!game.state.notes.includes('barangay')) {
        game.state.notes.push('barangay');
        game.state.flags.paskilSeen = true;
      }
    },
  });

  // a cassette left in the dark tunnel
  world.addInteractable({
    id: 'tape_under',
    x: -105.4,
    y: -10,
    z: -1.6,
    r: 1.2,
    prompt: () => 'Isang cassette sa madilim',
    visible: (game) => !game.inventory.has('tape_3') && !game.state.flags.tape3Taken,
    onUse: (game) => {
      game.state.flags.tape3Taken = true;
      game.inventory.add('tape_3');
      game.audio.play('paper', { volume: 0.6 });
      game.toast('Nakuha: Teyp ni Tatay #3 — “Pundasyon.”', { kind: 'item', icon: 'tape_3' });
    },
  });

  // frequency note — hidden in the underground, needed for ending C
  world.addInteractable({
    id: 'frequency',
    x: -114.6,
    y: -10,
    z: -1.8,
    r: 1.1,
    prompt: () => 'Sulat-kamay sa pader',
    visible: (game) => !game.state.flags.freqKnown,
    onUse: async (game) => {
      game.state.flags.freqKnown = true;
      if (!game.state.notes.includes('frequency')) game.state.notes.push('frequency');
      await game.ui.note(NOTES.frequency.title, NOTES.frequency.body);
      game.social.log('104.3 — lahat ng radyo, iisang tinig', 'warn');
    },
  });
}
