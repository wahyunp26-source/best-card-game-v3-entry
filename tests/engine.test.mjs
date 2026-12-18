// Balance + rules tests: node tests/engine.test.mjs
import assert from "node:assert";
import { CARD_POOL, RELICS, RIVALS } from "../game/src/cards.js";
import { counters, newDuel, playCard, simulate } from "../game/src/engine.js";

assert.equal(CARD_POOL.length, 72, "72-card pool");
assert.equal(RIVALS.length, 12, "12 rivals");
assert.equal(RELICS.length, 18, "18 relics");
assert.ok(counters("EMBER", "GROVE") && counters("GROVE", "GALE") &&
  counters("GALE", "TIDE") && counters("TIDE", "EMBER"), "counter cycle");
assert.ok(!counters("EMBER", "TIDE"), "no reverse counter");

// Chain mechanic: GROVE then EMBER counters it.
const s = newDuel(42, 6);
s.player.mana = 10;
const grove = { ...CARD_POOL.find((c) => c.element === "GROVE" && c.cost <= 3), uid: 9001 };
const ember = { ...CARD_POOL.find((c) => c.element === "EMBER" && c.cost <= 3), uid: 9002 };
s.player.hand = [grove, ember];
playCard(s, "player", 0);
const res = playCard(s, "player", 0);
assert.ok(res.chained, "second card chains");
assert.equal(s.combo, 2, "combo x2");
assert.ok(s.player.board[1].bonusAtk >= 1, "chain grants bonus ATK");

// 300 simulated duels all finish; greedy player wins a healthy share.
let wins = 0, chains = 0, turns = 0;
for (let seed = 1; seed <= 300; seed++) {
  const r = simulate(seed, 3 + (seed % 6));
  assert.ok(r.winner, `duel ${seed} finishes`);
  if (r.winner === "player") wins++;
  chains += r.bestChain; turns += r.turns;
}
console.log(`300 duels: greedy wins ${wins} (${(wins / 3).toFixed(1)}%), ` +
  `avg best chain x${(chains / 300).toFixed(2)}, avg turns ${(turns / 300).toFixed(1)}`);
assert.ok(wins > 90 && wins < 290, "balanced, not trivial or impossible");
console.log("PASS");
