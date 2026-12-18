# ★ Starfall Duel

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/inikangai14-sys/starfall-duel/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/inikangai14-sys/starfall-duel/reward.svg)

An original constellation card duel built for the [make.fun Best Card Game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

You face **Vesper, the Eclipse Dealer**. Her whole hand is face-up and her next
move is telegraphed in the top bar — so every turn is a real decision, not a guess:

- **⚔ Attack** — a card deals its big number. You have ⚡3 energy per turn; cards cost 1–3.
- **▲ ● ◆ ★ Counter +3** — Ember▲ beats Grove◆ beats Tide● beats Ember▲.
  Star★ counters every shield. Counter cards glow with a red COUNTER +3 tag.
- **✦ Combos** — chain one suit in a turn for +2, +4… bonus damage.
- **♥ Resonance** — play a pair of equal values in one turn to heal 4.
- **🛡 Shield** — the last suit you play guards you on Vesper's turn; she shields
  the suit she hoards. Read her intent, then race her, counter her, or heal through it.

First to bring the other from ♥30 to 0 wins. Score rewards damage, counters,
combos, healing, remaining health and a fast finish.

## Play

Static files, no build step, no network: open `game/index.html` in a desktop
browser, or serve the folder with any static HTTP server.

- **Mouse:** click a glowing card; click END TURN.
- **Keyboard:** `1`–`5` play a card, `Space`/`E` end turn, `Enter` start,
  `R` duel again, `M` toggle the procedural WebAudio sound.

## Structure

- `game/index.html` — table layout and card styling
- `game/src/deck.js` — suits (colour + shape), card pool, counter/combo math
- `game/src/ai-opponent.js` — Vesper's telegraphed planning and shield choice
- `game/src/render-table.js` — hands, centre pile, HP/energy/score rendering
- `game/src/animations.js` — starfield, card flight, banners, victory shower
- `game/src/audio.js` — synthesized WebAudio effects, no audio files
- `game/src/main.js` — turn flow, combos, resonance, win/loss
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged

MIT licensed. All names, cards and art are original to this game.
