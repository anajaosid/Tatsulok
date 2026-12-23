// On-screen controls for phones and tablets. Buttons and the thumb stick
// synthesize the same KeyboardEvents the keyboard would send, so every part of
// the game — movement, rails, dialogue, menus — works with zero changes.
// A portrait overlay asks the player to rotate to landscape before playing.

import { h } from './dom.js';

const isTouchDevice = () => (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);

export class TouchControls {
  constructor(game, root) {
    this.game = game;
    this.enabled = isTouchDevice();
    this.portrait = false;
    this.heldCodes = new Set();
    this.stickId = null;
    if (!this.enabled) return;
    this.build(root);
    this.bindOrientation();
    // own frame loop: updatePlay can freeze behind pause menus, but the
    // controls must still hide there
    const loop = () => {
      this.sync();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** press/release a physical key through the normal input pipeline */
  key(code, down) {
    const init = { code, bubbles: true, cancelable: true };
    if (down) {
      if (this.heldCodes.has(code)) return;
      this.heldCodes.add(code);
      window.dispatchEvent(new KeyboardEvent('keydown', init));
    } else {
      if (!this.heldCodes.has(code)) return;
      this.heldCodes.delete(code);
      window.dispatchEvent(new KeyboardEvent('keyup', init));
    }
  }

  releaseAll() {
    for (const c of [...this.heldCodes]) this.key(c, false);
  }

  /** fullscreen lives in the main menu / settings — delegate to the game */
  toggleFullscreen(labelEl) {
    this.game.toggleFullscreen(labelEl);
  }

  build(root) {
    this.el = h('div.touch-ui.hidden');

    /* left thumb stick — walk, climb, run at full deflection */
    this.knob = h('div.tstick-knob');
    this.stickBase = h('div.tstick', this.knob);
    const stickKeys = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', run: 'ShiftLeft' };
    const setDir = (on, code) => this.key(code, on);
    const stickState = { left: false, right: false, up: false, down: false, run: false };
    const applyStick = (state) => {
      for (const k of Object.keys(stickState)) {
        if (stickState[k] !== state[k]) {
          stickState[k] = state[k];
          setDir(state[k], stickKeys[k]);
        }
      }
    };
    const stickAt = (e) => {
      const r = this.stickBase.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const max = r.width * 0.36;
      const len = Math.hypot(dx, dy) || 1;
      if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
      this.knob.style.transform = `translate(calc(-50% + ${Math.round(dx)}px), calc(-50% + ${Math.round(dy)}px))`;
      const dead = r.width * 0.1;
      const state = {
        left: dx < -dead,
        right: dx > dead,
        up: dy < -dead,
        down: dy > dead,
        run: Math.hypot(dx, dy) > max * 0.72,
      };
      applyStick(state);
    };
    const stickEnd = (e) => {
      if (e && e.pointerId !== this.stickId) return;
      this.stickId = null;
      this.knob.style.transform = 'translate(-50%, -50%)';
      applyStick({ left: false, right: false, up: false, down: false, run: false });
    };
    this.stickBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.stickId = e.pointerId;
      try { this.stickBase.setPointerCapture(e.pointerId); } catch {}
      stickAt(e);
    });
    this.stickBase.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) stickAt(e);
    });
    this.stickBase.addEventListener('pointerup', stickEnd);
    this.stickBase.addEventListener('pointercancel', stickEnd);

    /* right-hand buttons */
    const btn = (label, code, cls = '') => {
      const b = h(cls ? `div.tbtn.${cls}` : 'div.tbtn', label);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch {}
        this.key(code, true);
      });
      const up = (e) => { e.preventDefault(); this.key(code, false); };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      return b;
    };
    const cluster = h('div.tbtns',
      btn('F', 'KeyF'), btn('Q', 'KeyQ'),
      btn('C', 'KeyC'), btn('▲', 'Space'),
      btn('E', 'KeyE', 'primary'));
    const corner = h('div.tcorner', btn('≡', 'Escape'));

    /* top-left tab, right under the stats: coded icons (no emoji) for
       bag / talaarawan / mapa. The handle minimizes the whole row — tap it
       again to bring it back, exactly like the stats panel. No X anywhere. */
    const ico = (paths) => h('span.tico', {
      html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`,
    });
    const bagSvg = '<path d="M8 8V6a4 4 0 0 1 8 0v2"/><rect x="5" y="8" width="14" height="13" rx="2"/><path d="M9 13h6"/>';
    const bookSvg = '<path d="M12 5c-2-1.4-4.4-2-7-2v15c2.6 0 5 .6 7 2 2-1.4 4.4-2 7-2V3c-2.6 0-5 .6-7 2z"/><path d="M12 5v15"/>';
    const mapSvg = '<path d="M9 4 3 6.5v14L9 18l6 2.5 6-2.5v-14L15 6.5 9 4z"/><path d="M9 4v14M15 6.5v14"/>';
    const bagBtn = btn(ico(bagSvg), 'KeyI', 'ticon');
    const bookBtn = btn(ico(bookSvg), 'KeyJ', 'ticon');
    const mapBtn = btn(ico(mapSvg), 'KeyM', 'ticon');
    const iconsRow = h('div.ticons-row', bagBtn, bookBtn, mapBtn);
    const iconsHandle = h('div.ticons-handle', h('span.tico', {
      html: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    }));
    const icons = h('div.ticons', iconsHandle, iconsRow);
    iconsHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      icons.classList.toggle('closed');
    });

    this.el.append(this.stickBase, cluster, icons, corner);
    root.append(this.el);

    /* rotate-to-landscape gate (fullscreen lives in the main menu / settings) */
    this.rot = h('div.rotate-screen.hidden',
      h('div.phone-icon'),
      h('h2', 'Ikot ang cellphone — PAHALANG'),
      h('p', 'I-play ang TATSULOK nang pahalagang pahalang (landscape).'),
      h('small', 'Rotate your phone to landscape to play'));
    root.append(this.rot);
  }

  bindOrientation() {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth;
      if (portrait === this.portrait) return;
      this.portrait = portrait;
      if (portrait) this.releaseAll();
      this.rot.classList.toggle('hidden', !portrait);
      this.sync();
    };
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', () => setTimeout(check, 150));
    check();
  }

  /** called every frame from UI.updateBubbles — hides controls in menus/dialogue */
  sync() {
    if (!this.enabled) return;
    const g = this.game;
    const hide = this.portrait
      || g.mode !== 'playing'
      || !!g.director
      || !!g.ui?.dialogueOpen
      || (g.ui?.screenLayer?.childElementCount || 0) > 0;
    if (hide) this.releaseAll();
    this.el.classList.toggle('hidden', hide);
  }
}
