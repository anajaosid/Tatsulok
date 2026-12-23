// Inventory, journal and map screens.

import { h, clear } from './dom.js';
import { ITEMS, itemIcon } from '../data/items.js';
import { NOTES } from '../data/notes.js';
import { NPC_NAMES } from '../systems/SocialGravity.js';
import { formatMoney } from '../core/util.js';
import { TRIANGLE } from '../world/World.js';

const closeRow = (game) => h('div.row.end', h('button.btn', { type: 'button', onclick: () => game.ui.back() }, 'Isara'));

export function inventoryScreen(game) {
  const grid = h('div.inv-grid');
  const detail = h('div.inv-detail');
  let selected = null;
  const render = () => {
    clear(grid);
    const items = game.inventory.list();
    if (!items.length) grid.append(h('p.muted', 'Wala kang dala.'));
    if (!items.some((i) => i.id === selected)) selected = items[0]?.id || null;
    for (const item of items) {
      const b = h(
        `button.slot-item${item.id === selected ? '.selected' : ''}`,
        { type: 'button', 'aria-label': item.name, onclick: () => show(item.id), onfocus: () => show(item.id, true) },
        h('img', { src: itemIcon(item.id), alt: '' }),
        item.count > 1 ? h('span.count', `×${item.count}`) : null,
      );
      b.dataset.id = item.id;
      grid.append(b);
    }
    describe();
  };
  const describe = () => {
    clear(detail);
    const item = ITEMS[selected];
    if (!item) return;
    const actions = h('div.row');
    if (item.use) {
      actions.append(
        h('button.btn', { type: 'button', onclick: () => {
          const msg = game.inventory.use(selected);
          if (msg && item.use !== 'tape') game.toast(msg);
          if (item.use === 'tape') game.ui.closeAll();
          else render();
        } }, item.use === 'tape' ? 'Pakinggan' : 'Gamitin'),
      );
    }
    if (item.icon === 'paper' && NOTES[selected]) actions.append(h('button.btn', { type: 'button', onclick: () => game.ui.note(NOTES[selected].title, NOTES[selected].body) }, 'Basahin'));
    detail.append(h('img.big', { src: itemIcon(selected), alt: '' }), h('h3', item.name), h('p', item.desc), actions);
  };
  const show = (id) => {
    if (selected === id) return;
    selected = id;
    for (const c of grid.children) c.classList.toggle('selected', c.dataset.id === id);
    describe();
  };
  render();
  const el = h('div.screen.modal', h('div.panel.wide', h('h2', 'Mga Gamit'), h('p.muted', `Pera: ${formatMoney(game.state.money)}`), h('div.inv-wrap', grid, detail), closeRow(game)));
  return {
    el,
    refresh: render,
    onClose: () => game.resume(),
    onKey: (code) => {
      if (game.input.matches(code, 'inventory')) {
        game.ui.back();
        return true;
      }
      return false;
    },
  };
}

const relWord = (v) => (v >= 40 ? 'Malapit na malapit' : v >= 15 ? 'May tiwala' : v > -10 ? 'Kakilala' : v > -30 ? 'Malamig' : 'Galit');
const standingWord = (v) => (v >= 30 ? 'Pinagkakatiwalaan' : v >= 5 ? 'Maayos' : v > -15 ? 'Karaniwan' : v > -40 ? 'Kahina-hinala' : 'Itinatakwil');
const repWord = (v) => (v >= 30 ? 'Minamahal ng komunidad' : v >= 8 ? 'Kilala bilang matulungin' : v > -8 ? 'Isa lang sa marami' : v > -30 ? 'Pinag-uusapan' : 'Iniiwasan');

export function journalScreen(game, tab = 'quests') {
  const tabs = [['quests', 'Mga Layunin'], ['weight', 'Bigat at Ugnayan'], ['log', 'Mga Nangyari'], ['notes', 'Sulat at Teyp']];
  const body = h('div.journal-body');
  const bar = h('div.tabs');
  let current = tab;
  const s = () => game.state;
  const views = {
    quests: () => {
      const list = game.quests.list();
      const active = list.filter((q) => !q.done);
      const done = list.filter((q) => q.done);
      return [
        h('h4', 'Kasalukuyan'),
        active.length
          ? active.map((q) =>
              h(`button.quest${game.state.tracked === q.id ? '.tracked' : ''}`, { type: 'button', onclick: () => { game.state.tracked = q.id; render(); } },
                h('b', `${q.main ? '▲ ' : '△ '}${q.title}`), h('small', q.text), h('em', q.act)))
          : h('p.muted', 'Wala pa.'),
        done.length ? [h('h4', 'Tapos na'), done.map((q) => h('div.quest.done', h('b', `${q.failed ? '✕' : '✓'} ${q.title}`)))] : null,
      ];
    },
    weight: () => {
      const burdens = game.social.burdens();
      const weight = game.social.weight();
      const rels = Object.entries(s().relationships).filter(([id]) => NPC_NAMES[id]);
      return [
        h('div.facts',
          h('div', h('small', 'Pera'), h('b', formatMoney(s().money))),
          h('div', h('small', 'Trabaho'), h('b', s().job === 'sandigan' ? (s().flags.promoted ? 'Supervisor, Montemayor' : 'File clerk, Montemayor') : s().flags.fired ? 'Natanggal' : 'Wala')),
          h('div', h('small', 'Tirahan'), h('b', { bahay: 'Apartment sa Ibaba', barangay: 'Barangay Hall', gitna: 'Boarding house sa Gitna' }[s().housing] || s().housing)),
          h('div', h('small', 'Antas sa mga opisyal'), h('b', standingWord(s().standing))),
          h('div', h('small', 'Komunidad'), h('b', repWord(s().reputation))),
        ),
        h('h4', 'Mga obligasyon'),
        s().obligations.length
          ? h('ul', s().obligations.map((o) => h('li', h('b', o.label), ` · ${formatMoney(o.amount)} · Araw ${o.due}${s().day > o.due ? ' (LAMPAS NA)' : ''}`,
              h('small.where', o.id === 'upa' ? ' — bayaran kay Aling Nena' : o.id === 'kuryente' ? ' — bayaran sa Barangay Hall' : o.id.startsWith('gamot') ? ' — bilhin kay Aling Nena at ibigay kay Nanay' : ''))))
          : h('p.muted', 'Wala kang utang na bayarin ngayon.'),
        h('h4', `Bigat ng lipunan: ${Math.round(weight * 100)}%`),
        burdens.length ? h('ul', burdens.map((b) => h('li', b.label))) : h('p.muted', 'Magaan ang hakbang mo.'),
        h('p.muted.small', 'Habang bumibigat, mas mabagal at mas nakakapagod ang pag-akyat.'),
        h('h4', 'Mga tao'),
        rels.length ? h('ul.rels', rels.map(([id, v]) => h('li', h('b', NPC_NAMES[id]), h('span', { class: v >= 15 ? 'good' : v < -10 ? 'bad' : '' }, relWord(v))))) : h('p.muted', 'Wala pang nabubuong ugnayan.'),
      ];
    },
    log: () => [s().log.length ? h('ul.log', [...s().log].reverse().map((l) => h(`li.${l.kind}`, h('small', `Araw ${l.day} `), l.text))) : h('p.muted', 'Wala pang naitala.')],
    notes: () => {
      const tapes = [1, 2, 3, 4, 5].map((n) => `tape_${n}`);
      return [
        h('h4', `Mga teyp ni Tatay (${tapes.filter((t) => game.inventory.has(t)).length}/5)`),
        h('div.tape-row', tapes.map((t, i) => game.inventory.has(t)
          ? h('button.btn', { type: 'button', onclick: () => { game.ui.closeAll(); game.story.playTape(t); } }, `▶ Teyp ${i + 1}`)
          : h('button.btn.ghost', { type: 'button', disabled: true }, `? ${i + 1}`))),
        h('h4', 'Mga nabasang sulat'),
        s().notes.length ? s().notes.filter((id) => NOTES[id]).map((id) => h('button.quest', { type: 'button', onclick: () => game.ui.note(NOTES[id].title, NOTES[id].body) }, h('b', NOTES[id].title))) : h('p.muted', 'Wala pa.'),
      ];
    },
  };
  const render = () => {
    clear(bar);
    for (const [id, label] of tabs) bar.append(h(`button.tab${id === current ? '.active' : ''}`, { type: 'button', onclick: () => { current = id; render(); bar.querySelector('.active')?.focus(); } }, label));
    clear(body);
    body.append(...views[current]().flat(Infinity).filter(Boolean));
  };
  render();
  const el = h('div.screen.modal', h('div.panel.wide', h('h2', 'Talaarawan'), bar, body, closeRow(game)));
  return {
    el,
    refresh: render,
    onClose: () => game.resume(),
    onKey: (code) => {
      if (game.input.matches(code, 'journal')) {
        game.ui.back();
        return true;
      }
      if (game.input.matches(code, 'left') || game.input.matches(code, 'right')) {
        const i = tabs.findIndex((t) => t[0] === current);
        current = tabs[(i + (game.input.matches(code, 'right') ? 1 : tabs.length - 1)) % tabs.length][0];
        render();
        bar.querySelector('.active')?.focus();
        return true;
      }
      return false;
    },
  };
}

export function mapScreen(game) {
  const sx = (x) => 300 + x * 1.62;
  const sy = (y) => 468 - (y - TRIANGLE.baseY) * 3.42;
  const seen = new Set(game.state.discovered);
  const areas = game.world.areas.filter((a) => !a.interior);
  const levelName = { under: 'Ilalim', ibaba: 'Ibaba', gitna: 'Gitna', lab: 'Pasilidad', tuktok: 'Tuktok', apex: 'Tugatog' };
  const color = { under: '#56636e', ibaba: '#9a9a9a', gitna: '#9fae86', lab: '#7fb8c8', tuktok: '#f2b84a', apex: '#e86a4a' };
  let n = 0;
  const marks = [];
  const legend = {};
  for (const a of areas) {
    const known = seen.has(a.id);
    if (a.hidden && !known) continue;
    n += 1;
    const y = a.mapY ?? a.y0 + 1;
    marks.push(`<line x1="${sx(a.x0) + 1}" x2="${sx(a.x1) - 1}" y1="${sy(y)}" y2="${sy(y)}" stroke="${known ? color[a.level] : '#3a3a40'}" stroke-width="7"/>`);
    const cx = sx((a.x0 + a.x1) / 2);
    marks.push(`<circle cx="${cx}" cy="${sy(y) - 11}" r="7.5" fill="#15151b" stroke="${known ? color[a.level] : '#4a4a52'}"/><text x="${cx}" y="${sy(y) - 8}" text-anchor="middle" font-size="9" fill="${known ? '#f4ead0' : '#6a6a72'}">${n}</text>`);
    (legend[a.level] ||= []).push(`${n}. ${known ? a.name : '???'}`);
  }
  const rails = game.world.rails
    .filter((r) => !r.flag || game.state.flags[r.flag])
    .map((r) => {
      const a = game.world.nodes.get(r.a);
      const b = game.world.nodes.get(r.b);
      return `<line x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="#c94a3a" stroke-width="1.6" stroke-dasharray="${r.type === 'ladder' ? '3 2' : 'none'}"/>`;
    });
  const tracked = game.quests.tracked();
  const p = game.player.pos;
  const atPoints = !tracked?.at ? [] : (Array.isArray(tracked.at[0]) ? tracked.at : [tracked.at]);
  const target = atPoints.map(([tx, ty]) => `<g class="pulse"><polygon points="${sx(tx)},${sy(ty) - 22} ${sx(tx) - 6},${sy(ty) - 32} ${sx(tx) + 6},${sy(ty) - 32}" fill="#ffd23f"/></g>`).join('');
  const svg = `<svg viewBox="0 0 600 490" role="img" aria-label="Mapa ng tatsulok">
    <polygon points="${sx(0)},${sy(TRIANGLE.apexY)} ${sx(TRIANGLE.halfBase)},${sy(TRIANGLE.baseY)} ${sx(-TRIANGLE.halfBase)},${sy(TRIANGLE.baseY)}" fill="#1b1b22" stroke="#8a7a5a" stroke-width="3"/>
    <polygon points="${sx(0)},${sy(112)} ${sx(31)},${sy(88)} ${sx(-31)},${sy(88)}" fill="#c9a227" opacity="0.8"/>
    ${[0, 30, 60].map((y) => `<line x1="${sx(-170 * (112 - y) / 128)}" x2="${sx(170 * (112 - y) / 128)}" y1="${sy(y) + 6}" y2="${sy(y) + 6}" stroke="#4a4436"/>`).join('')}
    <text x="40" y="${sy(8)}" fill="#8f8f8f" font-size="14">IBABA</text>
    <text x="105" y="${sy(38)}" fill="#9fae86" font-size="14">GITNA</text>
    <text x="175" y="${sy(68)}" fill="#f2b84a" font-size="14">TUKTOK</text>
    ${rails.join('')}${marks.join('')}
    <g transform="translate(${sx(p.x)},${sy(p.y + 1.4)})"><circle r="6" fill="#ff5a4a" stroke="#fff" stroke-width="2"/></g>
    ${target}
  </svg>`;
  const el = h(
    'div.screen.modal',
    h('div.panel.wide.map', h('h2', 'Mapa ng Tatsulok'), h('div.map-wrap', h('div.map-svg', { html: svg }), h('div.legend', Object.entries(legend).map(([level, list]) => h('div', h('b', { style: `color:${color[level]}` }, levelName[level]), h('ul', list.map((x) => h('li', x))))))), h('p.muted.small', '● Ikaw · ▼ Layunin · Pulang linya: mga hagdan'), closeRow(game)),
  );
  return {
    el,
    onClose: () => game.resume(),
    onKey: (code) => {
      if (game.input.matches(code, 'map')) {
        game.ui.back();
        return true;
      }
      return false;
    },
  };
}
