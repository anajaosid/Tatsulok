import { ITEMS } from '../data/items.js';

export class InventorySystem {
  constructor(game) {
    this.game = game;
  }

  get bag() {
    return this.game.state.inventory;
  }

  count(id) {
    return this.bag[id] || 0;
  }

  has(id) {
    return this.count(id) > 0;
  }

  add(id, n = 1, { silent = false } = {}) {
    const item = ITEMS[id];
    if (!item) throw new Error(`unknown item ${id}`);
    this.bag[id] = this.count(id) + n;
    if (item.key) this.bag[id] = 1;
    if (!silent) {
      this.game.audio.play('pickup', { volume: 0.55 });
      this.game.toast(`Nakuha: ${item.name}${n > 1 ? ` ×${n}` : ''}`, { kind: 'item', icon: id });
    }
  }

  remove(id, n = 1) {
    if (!this.has(id)) return false;
    this.bag[id] -= n;
    if (this.bag[id] <= 0) delete this.bag[id];
    return true;
  }

  list() {
    return Object.keys(this.bag)
      .filter((id) => ITEMS[id])
      .map((id) => ({ id, count: this.bag[id], ...ITEMS[id] }));
  }

  /** Use a consumable or tape from the inventory screen. Returns a message. */
  use(id) {
    const item = ITEMS[id];
    if (!item || !this.has(id)) return null;
    const stats = this.game.state.stats;
    switch (item.use) {
      case 'heal':
        if (stats.health >= 100) return 'Busog pa ang katawan mo.';
        stats.health = Math.min(100, stats.health + item.amount);
        break;
      case 'stamina':
        if (stats.stamina >= 100) return 'Hindi ka pa hinihingal.';
        stats.stamina = Math.min(100, stats.stamina + item.amount);
        break;
      case 'battery':
        if (stats.battery >= 95) return 'Puno pa ang baterya.';
        stats.battery = Math.min(100, stats.battery + item.amount);
        break;
      case 'tape':
        this.game.story.playTape(id);
        return 'Pinakikinggan...';
      default:
        return null;
    }
    this.remove(id);
    this.game.audio.play('pickup', { volume: 0.4 });
    return `Ginamit: ${item.name}`;
  }
}
