// Runs conversations and scripted scenes. A scene is an async function; if the
// game session changes (load, new game, title) it is cancelled cleanly.

export class Cancelled extends Error {
  constructor() {
    super('cancelled');
    this.name = 'Cancelled';
  }
}

export class DialogueSystem {
  constructor(game) {
    this.game = game;
    this.depth = 0;
  }

  get active() {
    return this.depth > 0;
  }

  reset() {
    this.depth = 0;
  }

  /**
   * Run a scene. `npc` (optional) turns to face the player. Player input is
   * disabled until the scene ends.
   */
  async run(scene, { npc = null, freeze = true } = {}) {
    const game = this.game;
    const session = game.session;
    const guard = () => {
      if (game.session !== session) throw new Cancelled();
    };
    this.depth += 1;
    if (freeze) game.player.control = false;
    if (npc) npc.startTalk(game.player);
    const d = {
      say: async (who, text, opts) => {
        guard();
        const speaker = who === npc?.id ? npc : game.npcs.get(who);
        if (speaker) speaker.setTalking(true);
        if (who === 'elias') game.player.character.talking = true;
        await game.ui.say(who, text, opts);
        if (speaker) speaker.setTalking(false);
        game.player.character.talking = false;
        guard();
      },
      narrate: async (text, opts) => {
        guard();
        await game.ui.say(null, text, opts);
        guard();
      },
      choose: async (options, opts) => {
        guard();
        const i = await game.ui.choose(options, opts);
        guard();
        return i;
      },
      note: async (title, body) => {
        guard();
        await game.ui.note(title, body);
        guard();
      },
      wait: async (seconds) => {
        guard();
        await game.scheduler.wait(seconds);
        guard();
      },
      walk: async (x, speed) => {
        guard();
        await game.player.walkTo(x, speed);
        guard();
      },
      guard,
      npc,
    };
    try {
      return await scene(d);
    } catch (err) {
      if (!(err instanceof Cancelled)) {
        console.error(err);
        game.toast('May nangyaring mali sa eksena.', { kind: 'bad' });
      }
      return undefined;
    } finally {
      if (game.session === session) {
        this.depth = Math.max(0, this.depth - 1);
        if (npc) npc.endTalk();
        if (!this.depth && freeze) game.player.control = true;
        game.autosaveSoon();
      }
    }
  }
}
