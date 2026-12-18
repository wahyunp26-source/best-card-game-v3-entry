# SIGIL LEGENDS — Chainbound Arena ✦🃏

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/wahyunp26-source/best-card-game-v3-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/wahyunp26-source/best-card-game-v3-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original hero card battler for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
Static files, no network, no build step — open `game/index.html` in desktop Chrome.

## The game

- **72-card pool** — 24 original heroes × Rare/Epic/Legend printings, 4 element
  courts (▲ Ember > ◆ Grove > ✦ Gale > ● Tide > ▲ Ember), readable cost / ATK / HP /
  keyword / rarity stars on every card.
- **✦ SIGIL CHAIN** — the signature mechanic: play a card whose element counters the
  previous card played this turn to extend the chain. Each link grants +1 ATK and
  +100 score; chain ×3 or more also burns the rival hero.
- **Real card table** — rival portrait + life + shield + mana gems, face-down rival
  hand, both boards in 4 lanes, your fanned hand, deck piles, discard, score/combo/
  turn, telegraphed intent (ghost of the rival's next card), court chronicle log.
- **8 keywords** — Rush, Taunt, Shield, Burn, Undying, Pierce, Echo, Mend, with
  element-counter ×1.5 damage and Pierce overkill flowing to the hero.
- **Campaign** — 12 named rivals from Pippa Emberwick to SIGIL PRIME, 18 relics,
  12 codex puzzles, persistent progress, title / win / loss screens with rewards.
- **Controls** — mouse (play card, select ready hero, click foe or rival hero) and
  keyboard (1–7 play, Q/W/R select lane, E end turn, M mute). Original WebAudio chimes.
- **Code** — `game/src/cards.js` pool/rivals/relics, `game/src/engine.js` pure battle
  rules + AI + balance simulator, `game/src/main.js` table UI/campaign/codex/tutorial,
  `game/src/style.css` original dusk-violet arena art direction. Pure stdlib, no assets.
- **Tests** — `node tests/engine.test.mjs`: pool counts, counter cycle, chain rules,
  300 simulated duels.

MIT licensed.
