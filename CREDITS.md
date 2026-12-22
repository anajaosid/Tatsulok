# Credits & technical notes

## Creator

**TATSULOK** — created by **Sid Anajao** (© 2026).

## Licenses & attribution

- **Three.js** — MIT License, © Three.js authors. Vendored in `vendor/three/`
  (r188).
- **Pixelify Sans** and **Silkscreen** fonts — SIL Open Font License 1.1
  (`public/fonts/LICENSE-*.txt`).
- **Voices** — generated with Microsoft Edge neural TTS (`fil-PH` voices)
  via `tools/generate_voice.py`; audio stored in `public/audio/narration/`.
- **Music, ambience and sound effects** — synthesized for this project with
  `tools/generate_audio.py` (numpy + ffmpeg).
- **Everything else** — code, textures, models and animation are generated at
  runtime; no external art assets.

## Running locally

```bash
npm start          # serves the game on http://localhost:8000
npm run check      # syntax-checks every source file
```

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
src/UI/             HUD, menus, panels, dialogue faces
src/data/           narration script, characters, items, quests, notes, NPC defs
public/audio/       generated music, ambience, SFX and narration
public/fonts/       Pixelify Sans + Silkscreen (OFL)
vendor/three/       Three.js r188 (MIT)
tools/              static server, syntax check, asset generators
docs/               NARRATION_SCRIPT.md — the voiced script table
```

## Controls (defaults)

| Action | Key |
| --- | --- |
| Move / depth | `A` `D` / `W` `S` |
| Run | `Shift` |
| Jump | `Space` |
| Crouch (quiet) | `C` |
| Interact / advance dialogue | `E` / `Enter` |
| Flashlight | `F` |
| Throw a can | `Q` |
| Inventory | `I` / `Tab` |
| Journal | `J` |
| Map | `M` |
| Pause | `Esc` / `P` |
| Skip the intro | `Esc` |

Rebindable in **Mga Setting → Mga Kontrol**.

## Save files

- Auto-save plus three manual slots (pause menu → *I-save ang Laro*).
- Corrupted saves are quarantined, never silently deleted.
- Settings and discovered endings persist separately.

## License

MIT — see [LICENSE](./LICENSE).
