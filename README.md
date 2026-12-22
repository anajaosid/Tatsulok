# TATSULOK

> “Sa bansang ang nasa tuktok ang laging busog, at ang nasa baba ang lugmok…
> Mananatili ka bang bulag sa gitna ng tatsulok?”

A Filipino-language **3D pixel-art** story game built with Three.js. You play
**Elias**, a young man from **IBABA** — the bottom level of a giant triangular
civilization — as he climbs toward **GITNA** and **TUKTOK**, carrying the
weight of rent, hunger, work and the people he cannot leave behind.

Everything runs in the browser: no server, no accounts, no network calls.
Saves live in `localStorage`.

## Running the game

```bash
cd TATSULOK
npm start          # serves the game on http://localhost:8000
```

Then open <http://localhost:8000> in a modern browser (Chrome, Edge, Firefox,
Safari). Use headphones — the narration and ambience are half the story.

No dependencies need to be installed: Three.js and the fonts are vendored in
`vendor/` and `public/fonts/`.

### Development helpers

```bash
npm run check      # syntax-checks every source file
```

## Controls

| Action | Default |
| --- | --- |
| Move / depth | `A` `D` / `W` `S` |
| Run | `Shift` |
| Jump | `Space` |
| Crouch (quiet) | `C` |
| Interact / talk / advance dialogue | `E` or `Enter` |
| Flashlight | `F` |
| Throw a can (distraction) | `Q` |
| Inventory | `I` or `Tab` |
| Journal | `J` |
| Map | `M` |
| Pause / menu | `Esc` or `P` |
| Skip the intro | `Esc` during the cinematic |

All keys can be rebound in **Mga Setting → Mga Kontrol**.

## The three levels

- **IBABA — ang mga nasa ilalim.** Grey, wet and crowded. Your home, the
  sari-sari store, the old school, the barangay hall, the flooded ruins —
  and the staircase everyone is forbidden to climb.
- **GITNA — ang mga nagsisikap.** Offices, permits, debts, the Montemayor
  Holdings file room and the list nobody is supposed to read.
- **TUKTOK — ang mga nasa itaas.** Gardens that never bloom, mirrors that
  behave strangely, and Don Aurelio's offer.

Below even Ibaba lies the **Daanang Ilalim**, where the rumble comes from.

## Save files

- Auto-save plus three manual slots (pause menu → *I-save ang Laro*).
- Corrupted saves are quarantined, never silently deleted.
- Settings and discovered endings persist separately.
- “Burahin ang lahat ng progreso” in settings wipes everything.

## Project layout

```
index.html          entry page + import map
styles.css          pixel UI
src/main.js         boots src/core/Game.js
src/core/           Game loop, renderer, camera, audio, input, saves, state
src/world/          World registry, districts (ibaba, stairs, under), kit, environment
src/characters/     skinned pixel-art character models
src/player/         Elias: movement, climbing, collision, flashlight
src/systems/        quests, dialogue, stealth, hunger, social gravity, inventory
src/story/          all conversations and story beats
src/cinematics/     intro sequence, death sequence, exterior diorama
src/UI/             HUD, menus, panels
src/data/           narration script, characters, items, quests, notes, NPC defs
public/audio/       generated music, ambience, SFX and narration (see below)
public/fonts/       Pixelify Sans + Silkscreen (OFL)
vendor/three/       Three.js r188 (MIT)
tools/              static server, syntax check, asset generators
docs/               NARRATION_SCRIPT.md — the voiced script table
```

## Assets & credits

- **Three.js** — MIT License, © Three.js authors. Vendored in `vendor/three/`.
- **Pixelify Sans** and **Silkscreen** — SIL Open Font License 1.1
  (`public/fonts/LICENSE-*.txt`).
- **Voices** — generated with Microsoft Edge neural TTS (`fil-PH` voices)
  via `tools/generate_voice.py` before runtime; audio stored in
  `public/audio/narration/`.
- **Music, ambience and sound effects** — synthesized for this project with
  `tools/generate_audio.py` (numpy + ffmpeg).
- **Everything else** — code, textures, models and animation generated at
  runtime; no external art assets.

## License

MIT — see [LICENSE](./LICENSE).
