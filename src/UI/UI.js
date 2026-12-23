// HUD, subtitles, prompts, dialogue, toasts and the screen stack.

import { h, clear } from './dom.js';
import { itemIcon } from '../data/items.js';
import { LOOKS } from '../data/characters.js';
import { formatMoney } from '../core/util.js';

const TEXT_SPEEDS = { slow: 28, normal: 48, fast: 90, instant: 10000 };

export class UI {
  constructor(game, root) {
    this.game = game;
    this.root = root;
    this.screens = [];
    this.bubbles = new Map();
    this.dialogueOpen = null;
    this.cooldown = 0;
    this.lastHud = '';
    this.handled = new Set(); // keys already consumed by UI this frame
    this.build();
    game.input.onKey((code, e) => this.onKey(code, e));
  }

  build() {
    this.hud = h('div.hud.hidden');
    this.stat = h('div.hud-stats');
    // click the stats to minimize them, click again to bring them back
    this.stat.title = 'I-click para i-minimize / ibalik';
    this.stat.addEventListener('click', () => this.stat.classList.toggle('min'));
    this.objective = h('div.hud-objective');
    this.hints = h('div.hud-hints');
    this.detect = h('div.hud-detect.hidden', h('span.eye', '◉'), h('div.meter', h('i')));
    this.hud.append(this.stat, this.objective, this.hints, this.detect);
    this.promptEl = h('div.prompt.hidden');
    this.toasts = h('div.toasts');
    this.banner = h('div.banner');
    this.cardEl = h('div.title-card');
    this.subEl = h('div.subtitle.hidden');
    this.bubbleLayer = h('div.bubbles');
    this.worldTarget = h('div.world-target.hidden', h('i'));
    this.dialogueEl = h('div.dialogue.hidden');
    this.screenLayer = h('div.screens');
    this.skipEl = h('div.skip.hidden');
    this.root.append(this.worldTarget, this.bubbleLayer, this.hud, this.promptEl, this.subEl, this.dialogueEl, this.cardEl, this.banner, this.toasts, this.screenLayer, this.skipEl);
  }

  /* ------------------------------ HUD ------------------------------ */

  showHud(on) {
    this.hud.classList.toggle('hidden', !on);
    if (!on) {
      this.prompt(null);
      this.clearBubbles();
    }
  }

  updateHud() {
    const s = this.game.state;
    const weight = this.game.social.weight();
    const tracked = this.game.quests.tracked();
    const inp = this.game.input;
    const key = JSON.stringify([
      s.day, s.money, Math.round(s.stats.health), Math.round(s.stats.stamina / 2), Math.round(s.stats.battery / 2), Math.round(weight * 20),
      tracked?.text, this.game.inventory.has('flashlight'), this.game.inventory.count('lata'), this.game.periodLabel(), this.game.areaName,
    ]);
    if (key === this.lastHud) return;
    this.lastHud = key;
    const bar = (label, value, cls) => h(`div.bar.${cls}`, h('span', label), h('div.track', h('i', { style: `width:${Math.max(0, value)}%` })));
    clear(this.stat);
    const rows = [
      h('div.money-line', h('span.day', `Araw ${s.day} · ${this.game.periodLabel()}`), h('span.money', formatMoney(s.money))),
      bar('Lakas', s.stats.health, 'health'),
      bar('Hingal', s.stats.stamina, 'stamina'),
      this.game.inventory.has('flashlight') ? bar('Baterya', s.stats.battery, 'battery') : null,
      weight > 0.04 ? h('div.weight', { title: 'Bigat ng lipunan: bumibigat ang iyong pag-akyat' }, h('span.tri', '▲'), h('span', 'Bigat'), h('div.track', h('i', { style: `width:${Math.round(weight * 100)}%` }))) : null,
      this.game.inventory.count('lata') ? h('div.tiny', `Lata ×${this.game.inventory.count('lata')} [${inp.label('throw')}]`) : null,
    ];
    this.stat.append(...rows.filter(Boolean));
    clear(this.objective);
    if (tracked)
      this.objective.append(h('div.q-title', `${tracked.main ? '▲' : '△'} ${tracked.title}`), h('div.q-text', tracked.text));
    if (this.game.areaName) this.objective.append(h('div.q-area', this.game.areaName));
    clear(this.hints);
    this.hints.append(this.game.touch?.enabled
      ? 'Joystick: galaw · E: makipag-ugnayan · ≡: menu'
      : `${inp.label('inventory')} Gamit · ${inp.label('journal')} Talaarawan · ${inp.label('map')} Mapa · ${inp.label('pause')} Menu`);
  }

  setDetection(value) {
    const on = value > 0.02;
    this.detect.classList.toggle('hidden', !on);
    if (on) {
      this.detect.querySelector('i').style.width = `${Math.min(100, value * 100)}%`;
      this.detect.classList.toggle('alert', value > 0.7);
    }
  }

  prompt(text, key = null) {
    if (!text) {
      this.promptEl.classList.add('hidden');
      this.promptText = null;
      return;
    }
    const label = key || this.game.input.label('interact');
    if (this.promptText === label + text) {
      this.promptEl.classList.remove('hidden');
      return;
    }
    this.promptText = label + text;
    clear(this.promptEl);
    this.promptEl.append(h('kbd', label), h('span', text));
    this.promptEl.classList.remove('hidden');
  }

  toast(text, { kind = 'info', icon = null, duration = 4.2 } = {}) {
    const el = h(`div.toast.${kind}`, icon ? h('img', { src: itemIcon(icon), alt: '' }) : null, h('span', text));
    this.toasts.append(el);
    while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
    setTimeout(() => el.classList.add('out'), duration * 1000);
    setTimeout(() => el.remove(), duration * 1000 + 450);
  }

  questBanner(kicker, title) {
    const el = h('div.quest-banner', h('small', kicker), h('strong', title));
    clear(this.banner);
    this.banner.append(el);
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => el.classList.add('out'), 3200);
  }

  titleCard(title, subtitle, seconds = 4) {
    const el = h('div.card', h('div.card-tri', '▲'), h('h2', title), h('p', subtitle));
    clear(this.cardEl);
    this.cardEl.append(el);
    setTimeout(() => el.classList.add('out'), seconds * 1000);
    setTimeout(() => el.remove(), seconds * 1000 + 900);
  }

  /* --------------------------- subtitles --------------------------- */

  subtitle(speaker, text) {
    if (!this.game.settings.subtitles && !this.forceSubtitles) return;
    clear(this.subEl);
    const parts = [speaker ? h('b', `${speaker}: `) : null, h('span', text)].filter(Boolean);
    this.subEl.append(...parts);
    this.subEl.classList.remove('hidden');
  }

  clearSubtitle(text) {
    if (text && !this.subEl.textContent.includes(text)) return;
    this.subEl.classList.add('hidden');
  }

  /* ---------------------------- bubbles ---------------------------- */

  bubble(key, position, text, seconds = 3.5, cls = '') {
    this.bubbles.get(key)?.el.remove();
    const el = h(`div.bubble.${cls || 'say'}`, text);
    this.bubbleLayer.append(el);
    this.bubbles.set(key, { el, position, until: this.game.time + seconds });
  }

  clearBubbles() {
    for (const b of this.bubbles.values()) b.el.remove();
    this.bubbles.clear();
  }

  updateBubbles() {
    const out = {};
    for (const [key, b] of this.bubbles) {
      if (this.game.time > b.until) {
        b.el.remove();
        this.bubbles.delete(key);
        continue;
      }
      const p = typeof b.position === 'function' ? b.position() : b.position;
      this.game.camera.project(p.x, p.y, p.z || 0, out);
      b.el.style.display = out.visible ? '' : 'none';
      b.el.style.transform = `translate(-50%, -100%) translate(${Math.round(out.x)}px, ${Math.round(out.y)}px)`;
    }
    this.updateWorldTarget(out);
    this.game.touch?.sync?.();
  }

  /** Gold▼ floating over the tracked objective when it is on this level. */
  updateWorldTarget(out = {}) {
    const tracked = this.game.quests?.tracked?.();
    const at = tracked?.at;
    const show = !!at && this.game.mode === 'playing' && !this.dialogueOpen;
    if (!show) {
      this.worldTarget.classList.add('hidden');
      return;
    }
    const pts = Array.isArray(at[0]) ? at : [at];
    const py = this.game.player.pos.y;
    const pt = pts.find(([, ty]) => Math.abs(py - ty) < 8);
    if (!pt) {
      this.worldTarget.classList.add('hidden');
      return;
    }
    this.game.camera.project(pt[0], pt[1] + 2.7, -2, out);
    if (!out.visible) {
      this.worldTarget.classList.add('hidden');
      return;
    }
    this.worldTarget.classList.remove('hidden');
    this.worldTarget.style.transform = `translate(${Math.round(out.x)}px, ${Math.round(out.y)}px)`;
  }

  /* ---------------------------- dialogue --------------------------- */

  /** Show a line and wait until the player advances. */
  say(speakerId, text, { voice = null, name = null } = {}) {
    const look = LOOKS[speakerId];
    const speaker = name || look?.name || (speakerId === 'elias' ? 'Elias' : speakerId || '▲');
    return new Promise((resolve) => {
      clear(this.dialogueEl);
      const body = h('div.line');
      const next = h('div.next', `▼ ${this.game.input.label('interact')}`);
      this.dialogueEl.append(h('div.col', h('div.speaker', speaker), body, next));
      this.dialogueEl.classList.remove('hidden');
      this.dialogueEl.classList.toggle('narration', !look);
      const rate = TEXT_SPEEDS[this.game.settings.textSpeed] || 48;
      const state = { type: 'say', text, body, next, shown: 0, rate, resolve, voice: null };
      next.style.visibility = 'hidden';
      this.dialogueOpen = state;
      this.dialogueEl.onclick = () => this.advance();
      if (voice) this.game.audio.voice(voice).then((v) => (state.voice = v));
    });
  }

  /**
   * options: [{label, hint, disabled}] -> resolves with the chosen index.
   */
  choose(options, { prompt = null, speakerId = 'elias' } = {}) {
    return new Promise((resolve) => {
      clear(this.dialogueEl);
      this.dialogueEl.classList.remove('hidden', 'narration');
      const list = h('div.choices');
      const state = { type: 'choose', options, index: options.findIndex((o) => !o.disabled), list, resolve };
      options.forEach((o, i) => {
        const btn = h('button.choice', { type: 'button', disabled: o.disabled || false }, h('kbd', String(i + 1)), h('span', o.label), o.hint ? h('small', o.hint) : null);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.pick(i);
        });
        btn.addEventListener('mouseenter', () => {
          if (!o.disabled) {
            state.index = i;
            this.markChoice();
          }
        });
        list.append(btn);
      });
      this.dialogueEl.append(
        h('div.col', h('div.speaker', prompt || 'Ano ang gagawin mo?'), list),
      );
      this.dialogueEl.onclick = null;
      this.dialogueOpen = state;
      this.markChoice();
    });
  }

  markChoice() {
    const s = this.dialogueOpen;
    if (s?.type !== 'choose') return;
    [...s.list.children].forEach((el, i) => el.classList.toggle('active', i === s.index));
  }

  pick(i) {
    const s = this.dialogueOpen;
    if (s?.type !== 'choose' || !s.options[i] || s.options[i].disabled) return;
    this.game.audio.play('ui_click', { volume: 0.5 });
    this.closeDialogue();
    s.resolve(i);
  }

  advance() {
    const s = this.dialogueOpen;
    if (s?.type !== 'say') return;
    if (s.shown < s.text.length) {
      s.shown = s.text.length;
      return;
    }
    s.voice?.stop();
    this.game.audio.play('ui_click', { volume: 0.3 });
    this.closeDialogue();
    s.resolve();
  }

  closeDialogue() {
    this.dialogueOpen = null;
    this.dialogueEl.classList.add('hidden');
    this.cooldown = 0.25;
  }

  updateDialogue(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const s = this.dialogueOpen;
    if (!s || s.type !== 'say') return;
    const before = Math.floor(s.shown);
    s.shown = Math.min(s.text.length, s.shown + dt * s.rate);
    s.body.textContent = s.text.slice(0, Math.floor(s.shown));
    s.next.style.visibility = s.shown >= s.text.length ? 'visible' : 'hidden';
    if (Math.floor(s.shown / 3) !== Math.floor(before / 3) && s.shown < s.text.length) this.game.onTypeTick?.();
  }

  /* ----------------------------- screens --------------------------- */

  /** Push a full-screen panel. `onKey` may handle keys itself. */
  open(screen) {
    const el = screen.el;
    const prev = this.screens[this.screens.length - 1];
    if (prev) prev.el.classList.add('covered');
    this.screens.push(screen);
    this.screenLayer.append(el);
    this.cooldown = 0.2;
    this.focusFirst(el);
    this.game.audio.play('ui_open', { volume: 0.25 });
    screen.onOpen?.();
  }

  get top() {
    return this.screens[this.screens.length - 1] || null;
  }

  back() {
    const screen = this.screens.pop();
    if (!screen) return;
    screen.el.remove();
    screen.onClose?.();
    const prev = this.top;
    if (prev) {
      prev.el.classList.remove('covered');
      prev.refresh?.();
      this.focusFirst(prev.el);
    }
    this.cooldown = 0.25;
  }

  closeAll() {
    while (this.screens.length) {
      const s = this.screens.pop();
      s.el.remove();
      s.onClose?.();
    }
    this.cooldown = 0.25;
  }

  focusables(el) {
    return [...el.querySelectorAll('button:not([disabled]), input, select, [tabindex="0"]')].filter((n) => n.offsetParent !== null);
  }

  focusFirst(el) {
    requestAnimationFrame(() => {
      const list = this.focusables(el);
      const preferred = el.querySelector('[data-focus]');
      (preferred || list[0])?.focus({ preventScroll: true });
    });
  }

  moveFocus(dir) {
    const list = this.focusables(this.top.el);
    if (!list.length) return;
    let i = list.indexOf(document.activeElement);
    i = i < 0 ? 0 : (i + dir + list.length) % list.length;
    list[i].focus({ preventScroll: true });
    list[i].scrollIntoView({ block: 'nearest' });
    this.game.audio.play('ui_hover', { volume: 0.4 });
  }

  onKey(code, e) {
    const input = this.game.input;
    const top = this.top;
    if (!top && this.game.director && (code === 'Escape' || input.matches(code, 'pause'))) {
      this.game.requestSkip?.();
      return this.consumeAll(code);
    }
    if (top) {
      if (top.onKey?.(code, e)) return this.consumeAll(code);
      if (code === 'Escape' || (input.matches(code, 'pause') && !top.noBack)) {
        if (!top.noBack) this.back();
        return this.consumeAll(code);
      }
      const active = document.activeElement;
      const range = active && active.type === 'range';
      if (input.matches(code, 'down') || (code === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        this.moveFocus(1);
      } else if (input.matches(code, 'up') || (code === 'Tab' && e.shiftKey)) {
        e.preventDefault();
        this.moveFocus(-1);
      } else if (range && (input.matches(code, 'left') || input.matches(code, 'right'))) {
        e.preventDefault();
        active.stepUp?.(0);
        const step = Number(active.step || 1);
        active.value = String(Number(active.value) + (input.matches(code, 'right') ? step : -step));
        active.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (code === 'Enter' || code === 'Space' || input.matches(code, 'interact')) {
        if (active && top.el.contains(active) && active.tagName === 'BUTTON') {
          e.preventDefault();
          active.click();
        }
      } else if (input.matches(code, 'left') || input.matches(code, 'right')) {
        if (active?.dataset?.cycle) {
          e.preventDefault();
          active.dispatchEvent(new CustomEvent('cycle', { detail: input.matches(code, 'right') ? 1 : -1 }));
        }
      }
      return this.consumeAll(code);
    }
    const d = this.dialogueOpen;
    if (d) {
      if (d.type === 'say' && (input.matches(code, 'interact') || code === 'Space' || code === 'Enter')) {
        this.advance();
        return this.consumeAll(code);
      }
      if (d.type === 'choose') {
        const num = Number(code.replace(/^(Digit|Numpad)/, ''));
        if (/^(Digit|Numpad)\d$/.test(code) && num >= 1 && num <= d.options.length) this.pick(num - 1);
        else if (input.matches(code, 'down') || input.matches(code, 'right')) this.stepChoice(1);
        else if (input.matches(code, 'up') || input.matches(code, 'left')) this.stepChoice(-1);
        else if (code === 'Enter' || code === 'Space' || input.matches(code, 'interact')) this.pick(d.index);
        return this.consumeAll(code);
      }
      if (input.matches(code, 'pause')) return undefined; // the game may pause mid-dialogue
      return this.consumeAll(code);
    }
    return undefined;
  }

  stepChoice(dir) {
    const d = this.dialogueOpen;
    const n = d.options.length;
    for (let i = 1; i <= n; i++) {
      const j = (d.index + dir * i + n * 2) % n;
      if (!d.options[j].disabled) {
        d.index = j;
        break;
      }
    }
    this.markChoice();
    this.game.audio.play('ui_hover', { volume: 0.4 });
  }

  consumeAll(code) {
    if (code !== undefined) this.handled.add(code);
    this.game.input.justPressed.clear();
  }

  /** Modal yes/no question. */
  confirm(title, message, { yes = 'Oo', no = 'Hindi', danger = false } = {}) {
    return new Promise((resolve) => {
      const done = (value) => {
        this.back();
        resolve(value);
      };
      const el = h(
        'div.screen.modal',
        h(
          'div.panel.small',
          h('h3', title),
          h('p', message),
          h('div.row', h(`button.btn${danger ? '.danger' : ''}`, { type: 'button', onclick: () => done(true) }, yes), h('button.btn', { type: 'button', 'data-focus': true, onclick: () => done(false) }, no)),
        ),
      );
      this.open({
        el,
        onKey: (code) => {
          if (code === 'Escape') {
            done(false);
            return true;
          }
          if (this.game.input.matches(code, 'left') || this.game.input.matches(code, 'right')) {
            this.moveFocus(1);
            return true;
          }
          return false;
        },
      });
    });
  }

  /** A readable piece of paper. */
  note(title, body) {
    return new Promise((resolve) => {
      const close = () => {
        this.back();
        resolve();
      };
      const el = h(
        'div.screen.modal',
        h('div.paper', h('h3', title), ...body.split('\n').map((line) => h('p', line || ' ')), h('button.btn', { type: 'button', onclick: close }, 'Isara')),
      );
      this.open({
        el,
        noBack: true,
        onKey: (code) => {
          if (code === 'Escape' || this.game.input.matches(code, 'interact') || code === 'Enter' || code === 'Space') {
            close();
            return true;
          }
          return false;
        },
      });
    });
  }

  skipHint(text, progress = 0) {
    if (!text) {
      this.skipEl.classList.add('hidden');
      this.skipEl.onclick = null;
      return;
    }
    this.skipEl.classList.remove('hidden');
    clear(this.skipEl);
    this.skipEl.append(h('span', text), h('div.track', h('i', { style: `width:${Math.round(progress * 100)}%` })));
    this.skipEl.onclick = () => this.game.requestSkip?.();
  }

  reset() {
    this.closeDialogue();
    this.closeAll();
    this.clearBubbles();
    this.clearSubtitle();
    this.prompt(null);
    this.skipHint(null);
    clear(this.banner);
    clear(this.cardEl);
    this.lastHud = '';
    this.setDetection(0);
  }
}
