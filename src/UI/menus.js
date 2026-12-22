// Title, pause, save/load, settings, controls, about and ending screens.

import { h, clear } from './dom.js';
import { ACTION_LABELS, keyName, DEFAULT_BINDINGS } from '../core/InputManager.js';
import { formatMoney } from '../core/util.js';

const btn = (label, onclick, extra = {}) => h(`button.btn${extra.cls ? `.${extra.cls}` : ''}`, { type: 'button', onclick, ...extra.attrs }, label);

const logo = () =>
  h('div.logo', {
    html: `<svg viewBox="0 0 120 104" aria-hidden="true">
      <polygon points="60,4 116,100 4,100" fill="none" stroke="currentColor" stroke-width="5"/>
      <polygon points="60,4 76,31 44,31" fill="#e8b93c"/>
      <path d="M30 56 H90 M17 78 H103" stroke="currentColor" stroke-width="3"/>
      <path d="M52 100 V86 H60 V72 H68 V58 H60 V44 H66" stroke="#c94a3a" stroke-width="3.5" fill="none"/>
    </svg>`,
  });

function screen(cls, panel) {
  return h(`div.screen.${cls}`, panel);
}

export function titleScreen(game) {
  const hasSave = !!game.save.latestSlot();
  const found = game.save.endingsSeen().length;
  const el = h(
    'div.screen.title',
    h(
      'div.title-block',
      logo(),
      h('h1', 'TATSULOK'),
      h('p.tagline', '“Sa bansang ang nasa tuktok ang laging busog, at ang nasa baba ang lugmok...', h('br'), 'Mananatili ka bang bulag sa gitna ng tatsulok?”'),
    ),
    h(
      'nav.menu',
      btn('Magpatuloy', () => game.continueGame(), { attrs: { disabled: !hasSave, 'data-focus': hasSave } }),
      btn('Bagong Laro', async () => {
        if (hasSave && !(await game.ui.confirm('Bagong Laro', 'Magsisimula sa umpisa. Mananatili ang mga manual save; papalitan ang auto-save. Ituloy?'))) return;
        game.newGame();
      }, { attrs: { 'data-focus': !hasSave } }),
      btn('I-load ang Laro', () => game.ui.open(slotScreen(game, 'load'))),
      btn('Mga Setting', () => game.ui.open(settingsScreen(game))),
      btn('Mga Kontrol', () => game.ui.open(controlsScreen(game))),
      btn('Tungkol', () => game.ui.open(aboutScreen(game))),
    ),
    h('div.title-foot', h('span', 'Mas mainam gamit ang headphones · Keyboard'), found ? h('span', `Mga wakas na natuklasan: ${found}/3`) : null),
  );
  return { el, noBack: true };
}

export function pauseScreen(game) {
  const el = screen(
    'modal.pause',
    h(
      'div.panel.small',
      h('h2', 'Nakahinto'),
      h('p.muted', `${game.areaName || ''} · Araw ${game.state.day}`),
      h(
        'nav.menu',
        btn('Ipagpatuloy', () => game.ui.back(), { attrs: { 'data-focus': true } }),
        btn('I-save ang Laro', () => game.ui.open(slotScreen(game, 'save')), { attrs: { disabled: !game.canSave() } }),
        btn('I-load ang Laro', () => game.ui.open(slotScreen(game, 'load'))),
        btn('Mga Setting', () => game.ui.open(settingsScreen(game))),
        btn('Mga Kontrol', () => game.ui.open(controlsScreen(game))),
        btn('Bumalik sa Main Menu', async () => {
          if (await game.ui.confirm('Main Menu', 'Mawawala ang hindi pa nase-save na progreso mula sa huling auto-save.')) game.toTitle();
        }),
      ),
    ),
  );
  return {
    el,
    onClose: () => game.resume(),
  };
}

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function slotScreen(game, mode) {
  const list = h('div.slots');
  const status = h('p.status');
  const render = () => {
    clear(list);
    for (const slot of game.save.list()) {
      const name = slot.slot === 'auto' ? 'Auto-save' : `Puwesto ${slot.slot}`;
      const info = slot.empty
        ? h('div.slot-info', h('b', name), h('small', 'Walang laman'))
        : slot.broken
          ? h('div.slot-info', h('b', name), h('small.bad', slot.error))
          : h(
              'div.slot-info',
              h('b', name),
              h('small', `Araw ${slot.summary?.day ?? '?'} · ${slot.summary?.area ?? ''} · ${formatMoney(slot.summary?.money ?? 0)}`),
              h('small', formatDate(slot.savedAt)),
            );
      const actions = h('div.row');
      if (mode === 'save' && slot.slot !== 'auto') {
        actions.append(
          btn('I-save', async () => {
            if (!slot.empty && !(await game.ui.confirm('Palitan ang save?', `Mapapatungan ang ${name}.`))) return;
            const ok = game.saveGame(slot.slot);
            status.textContent = ok ? `Na-save sa ${name}.` : game.save.lastError;
            render();
          }),
        );
      }
      if (mode === 'load' && !slot.empty) {
        actions.append(btn('I-load', () => game.loadGame(slot.slot), { attrs: { disabled: !!slot.broken && false } }));
      }
      if (!slot.empty) {
        actions.append(
          btn('Burahin', async () => {
            if (await game.ui.confirm('Burahin ang save?', `Hindi na maibabalik ang ${name}.`, { danger: true })) {
              game.save.remove(slot.slot);
              render();
            }
          }, { cls: 'ghost' }),
        );
      }
      list.append(h('div.slot', info, actions));
    }
  };
  render();
  const el = screen(
    'modal',
    h(
      'div.panel',
      h('h2', mode === 'save' ? 'I-save ang Laro' : 'I-load ang Laro'),
      game.save.persistent ? null : h('p.bad', 'Hindi available ang localStorage: mawawala ang save kapag isinara ang tab.'),
      list,
      status,
      h('div.row.end', btn('Bumalik', () => game.ui.back())),
    ),
  );
  return { el, refresh: render };
}

function cycleButton(options, value, onChange) {
  let i = Math.max(0, options.findIndex((o) => o[0] === value));
  const label = () => `◀ ${options[i][1]} ▶`;
  const b = h('button.cycle', { type: 'button', 'data-cycle': '1' }, label());
  const set = (dir) => {
    i = (i + dir + options.length) % options.length;
    b.textContent = label();
    onChange(options[i][0]);
  };
  b.addEventListener('click', () => set(1));
  b.addEventListener('cycle', (e) => set(e.detail));
  return b;
}

function toggle(value, onChange) {
  return cycleButton([[true, 'Bukas'], [false, 'Sarado']], value, onChange);
}

function slider(value, min, max, step, onChange, format = (v) => `${Math.round(v * 100)}%`) {
  const out = h('output', format(value));
  const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step) });
  input.value = String(value);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = format(v);
    onChange(v);
  });
  return h('div.slider', input, out);
}

export function settingsScreen(game) {
  const s = game.settings;
  const set = (patch) => game.applySettings(patch);
  const vol = (key) => slider(s.volumes[key], 0, 1, 0.05, (v) => set({ volumes: { ...game.settings.volumes, [key]: v } }));
  const row = (label, control, hint) => h('label.setting', h('span', label, hint ? h('small', hint) : null), control);
  const el = screen(
    'modal',
    h(
      'div.panel.wide',
      h('h2', 'Mga Setting'),
      h(
        'div.settings-grid',
        h(
          'section',
          h('h4', 'Grapiks'),
          row('Kalidad', cycleButton([['low', 'Mababa'], ['medium', 'Katamtaman'], ['high', 'Mataas']], s.quality, (v) => set({ quality: v }))),
          row('Resolution scale', slider(s.resScale, 0.6, 1.5, 0.1, (v) => set({ resScale: v }))),
          row('Outline', toggle(s.outline, (v) => set({ outline: v }))),
          row('Buong screen', btn(document.fullscreenElement ? 'Lumabas' : 'Buksan', (e) => {
            if (document.fullscreenElement) document.exitFullscreen?.();
            else document.documentElement.requestFullscreen?.().catch(() => {});
            e.currentTarget.textContent = document.fullscreenElement ? 'Buksan' : 'Lumabas';
          })),
        ),
        h(
          'section',
          h('h4', 'Tunog'),
          row('Pangkalahatan', vol('master')),
          row('Musika', vol('music')),
          row('Mga epekto (SFX)', vol('sfx')),
          row('Ambience', vol('ambience')),
          row('Pagsasalaysay', vol('narration')),
        ),
        h(
          'section',
          h('h4', 'Accessibility'),
          row('Subtitles', toggle(s.subtitles, (v) => set({ subtitles: v }))),
          row('Bilis ng dialogue', cycleButton([['slow', 'Mabagal'], ['normal', 'Normal'], ['fast', 'Mabilis'], ['instant', 'Agad']], s.textSpeed, (v) => set({ textSpeed: v }))),
          row('Camera shake', toggle(s.shake, (v) => set({ shake: v }))),
          row('Bawas-galaw', toggle(s.reducedMotion, (v) => set({ reducedMotion: v })), 'Mas banayad na camera at pag-ikot'),
          row('Laki ng teksto', cycleButton([[1, 'Normal'], [1.2, 'Malaki'], [1.4, 'Mas malaki']], s.textScale, (v) => set({ textScale: v }))),
        ),
      ),
      h(
        'div.row.end',
        btn('Burahin ang lahat ng progreso', async () => {
          if (await game.ui.confirm('Burahin ang lahat?', 'Mabubura ang lahat ng save at mga natuklasang wakas. Sigurado ka ba?', { danger: true, yes: 'Burahin' })) {
            game.save.resetProgress();
            game.toast('Nabura ang progreso.', { kind: 'warn' });
          }
        }, { cls: 'ghost' }),
        btn('Bumalik', () => game.ui.back(), { attrs: { 'data-focus': true } }),
      ),
    ),
  );
  return { el };
}

export function controlsScreen(game) {
  const list = h('div.keys');
  let waiting = null;
  const render = () => {
    clear(list);
    for (const [action, label] of Object.entries(ACTION_LABELS)) {
      const codes = game.input.bindings[action] || [];
      const b = h('button.key', { type: 'button' }, waiting === action ? 'Pindutin ang key…' : codes.map(keyName).join(' / '));
      b.addEventListener('click', () => {
        waiting = action;
        render();
        game.input.captureNext((code) => {
          waiting = null;
          if (code !== 'Escape') {
            const bindings = structuredClone(game.input.bindings);
            for (const a of Object.keys(bindings)) bindings[a] = bindings[a].filter((c) => c !== code);
            bindings[action] = [code, ...bindings[action].filter((c) => c !== code)].slice(0, 2);
            for (const a of Object.keys(bindings)) if (!bindings[a].length) bindings[a] = DEFAULT_BINDINGS[a].filter((c) => c !== code).slice(0, 1);
            game.applySettings({ bindings });
          }
          render();
          list.querySelector(`[data-action="${action}"]`)?.focus();
        });
      });
      b.dataset.action = action;
      list.append(h('div.key-row', h('span', label), b));
    }
  };
  render();
  const el = screen(
    'modal',
    h(
      'div.panel.wide',
      h('h2', 'Mga Kontrol'),
      h('p.muted', 'Pumili ng aksiyon para palitan ang key. Esc = kanselahin.'),
      list,
      h('p.muted.small', 'Sa mga hagdan: W/S para umakyat at bumaba. Sa mga pinto: E. Sa malalawak na lugar: W/S para lumalim o lumapit.'),
      h(
        'div.row.end',
        btn('Ibalik sa default', () => {
          game.applySettings({ bindings: null });
          render();
        }, { cls: 'ghost' }),
        btn('Bumalik', () => game.ui.back(), { attrs: { 'data-focus': true } }),
      ),
    ),
  );
  return { el };
}

export function aboutScreen(game) {
  const el = screen(
    'modal',
    h(
      'div.panel',
      logo(),
      h('h2', 'Tungkol sa TATSULOK'),
      h('p', 'Isang 3D pixel-art na larong katatakutan tungkol sa isang lipunang itinayo sa loob ng higanteng tatsulok, at sa presyo ng pag-angat.'),
      h('p.credit', 'Created by Sid Anajao'),
      h('h4', 'Mga pagkilala'),
      h('ul',
        h('li', 'Three.js (MIT License) para sa 3D rendering'),
        h('li', 'Pixelify Sans at Silkscreen (SIL Open Font License)'),
        h('li', 'Mga boses: Microsoft Edge neural TTS (fil-PH), ginawa bago pa patakbuhin ang laro'),
        h('li', 'Orihinal na musika at mga sound effect, sininthesize para sa larong ito'),
        h('li', 'Orihinal na mga modelo, texture at animation, ginawa sa code'),
      ),
      h('p.muted.small', 'Walang server, walang bayad na API. Ang mga save ay nasa iyong browser lamang.'),
      h('div.row.end', btn('Bumalik', () => game.ui.back(), { attrs: { 'data-focus': true } })),
    ),
  );
  return { el };
}

export function endingScreen(game, { code, title, text, decisions }) {
  const found = game.save.endingsSeen();
  const el = screen(
    'ending',
    h(
      'div.panel.wide',
      h('small.kicker', `Wakas ${code}`),
      h('h2', title),
      h('p', text),
      h('h4', 'Ang mga pinili mo'),
      h('ul.decisions', decisions.length ? decisions.map((d) => h('li', h('b', `Araw ${d.day} `), d.text)) : h('li', 'Walang naitalang mabigat na pasya.')),
      h('p.muted', `Mga wakas na natuklasan: ${found.length}/3${found.includes('C') ? '' : ' · May daan pang hindi mo nakikita.'}`),
      h('div.row.end', btn('Bumalik sa Main Menu', () => game.toTitle(), { attrs: { 'data-focus': true } })),
    ),
  );
  return { el, noBack: true };
}

export function loadingScreen() {
  const fill = h('i');
  const label = h('p', 'Naglo-load…');
  const el = h('div.screen.loading', logo(), h('h1', 'TATSULOK'), h('div.track', fill), label);
  return {
    el,
    noBack: true,
    progress(k, text) {
      fill.style.width = `${Math.round(k * 100)}%`;
      if (text) label.textContent = text;
    },
  };
}
