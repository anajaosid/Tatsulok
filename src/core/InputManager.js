// Keyboard input with rebindable actions.

export const DEFAULT_BINDINGS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  run: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  crouch: ['KeyC'],
  interact: ['KeyE', 'Enter'],
  flashlight: ['KeyF'],
  throw: ['KeyQ'],
  inventory: ['KeyI', 'Tab'],
  journal: ['KeyJ'],
  map: ['KeyM'],
  pause: ['Escape', 'KeyP'],
};

export const ACTION_LABELS = {
  left: 'Kaliwa',
  right: 'Kanan',
  up: 'Umakyat / Lumalim',
  down: 'Bumaba / Lumapit',
  run: 'Tumakbo',
  jump: 'Tumalon',
  crouch: 'Yumuko (tahimik)',
  interact: 'Makipag-ugnayan',
  flashlight: 'Flashlight',
  throw: 'Maghagis ng lata',
  inventory: 'Gamit (Inventory)',
  journal: 'Talaarawan (Journal)',
  map: 'Mapa',
  pause: 'Itigil / Menu',
};

export function keyName(code) {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'R-Shift',
    Space: 'Space', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl',
  };
  return map[code] || code;
}

export class InputManager {
  constructor() {
    this.bindings = structuredClone(DEFAULT_BINDINGS);
    this.down = new Set();
    this.justPressed = new Set();
    this.capture = null;
    this.listeners = [];
    this.virtual = new Set(); // used by automated tests

    window.addEventListener('keydown', (e) => {
      if (this.capture) {
        e.preventDefault();
        const cb = this.capture;
        this.capture = null;
        cb(e.code);
        return;
      }
      const isGameKey = Object.values(this.bindings).some((codes) => codes.includes(e.code));
      const typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (isGameKey && !typing) e.preventDefault();
      if (!e.repeat) {
        this.justPressed.add(e.code);
        for (const fn of this.listeners) fn(e.code, e);
      }
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  onKey(fn) {
    this.listeners.push(fn);
  }

  setBindings(b) {
    this.bindings = structuredClone({ ...DEFAULT_BINDINGS, ...(b || {}) });
  }

  matches(code, action) {
    return (this.bindings[action] || []).includes(code);
  }

  held(action) {
    if (this.virtual.has(action)) return true;
    return (this.bindings[action] || []).some((c) => this.down.has(c));
  }

  pressed(action) {
    return (this.bindings[action] || []).some((c) => this.justPressed.has(c));
  }

  consume(action) {
    for (const c of this.bindings[action] || []) this.justPressed.delete(c);
  }

  captureNext(cb) {
    this.capture = cb;
  }

  endFrame() {
    this.justPressed.clear();
  }

  label(action) {
    return keyName((this.bindings[action] || [])[0]);
  }
}
