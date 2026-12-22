// Entry point: build the game and surface any fatal error on screen.

import { Game } from './core/Game.js';

const canvas = document.getElementById('game');
const uiRoot = document.getElementById('ui');

try {
  const game = new Game(canvas, uiRoot);
  window.__tatsulok = game; // used by automated tests
  game.init().catch((err) => {
    console.error(err);
    showFatal(err);
  });
} catch (err) {
  console.error(err);
  showFatal(err);
}

function showFatal(err) {
  const el = document.createElement('div');
  el.className = 'fatal';
  el.innerHTML = `<h1>TATSULOK</h1><p>Nabigong simulan ang laro.</p><pre>${String(err?.stack || err).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</pre>`;
  document.body.append(el);
  try {
    fetch('/__report', { method: 'POST', mode: 'cors', body: JSON.stringify({ href: location.href, reason: 'showFatal', errors: [String(err?.stack || err)] }) }).catch(() => {});
  } catch {}
}
