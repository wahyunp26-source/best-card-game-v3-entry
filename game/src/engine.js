// SIGIL LEGENDS — Chainbound Arena: pure battle engine (no DOM).
// Signature mechanic: the SIGIL CHAIN. Each card you play whose element
// counters the previous card played this turn extends the chain; every
// link grants +1 attack to the card just played and +100 score, and a
// chain of x3 or more also burns the enemy hero. Counter cycle:
// EMBER > GROVE > GALE > TIDE > EMBER.
import { CARD_POOL, ELEMENTS, RIVALS } from "./cards.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function counters(a, b) {
  return ELEMENTS[a]?.beats === b;
}

let uid = 1;
export function makeDeck(rng, elementBias = null) {
  const pool = CARD_POOL.filter((c) => c.rarity !== "LEGEND" || rng() < 0.5);
  const deck = [];
  while (deck.length < 24) {
    const c = pool[Math.floor(rng() * pool.length)];
    if (elementBias && c.element !== elementBias && rng() < 0.55) continue;
    if (deck.filter((d) => d.name === c.name).length >= 2) continue;
    deck.push({ ...c, uid: uid++ });
  }
  return deck.sort(() => rng() - 0.5);
}

export function newDuel(seed = 1, rivalIndex = 0) {
  const rng = mulberry(seed);
  const rival = RIVALS[Math.min(rivalIndex, RIVALS.length - 1)];
  const state = {
    rng, rival, turn: 1, phase: "player", winner: null,
    score: 0, combo: 0, bestChain: 0, chain: [], log: [],
    player: side("You", "Challenger of the Chainbound Arena", "♚", 30, makeDeck(rng)),
    foe: side(rival.name, rival.title, rival.glyph, rival.life, makeDeck(rng, rival.element)),
  };
  draw(state.player, 5); draw(state.foe, 4);
  state.player.mana = state.player.maxMana = 4;
  state.foe.mana = state.foe.maxMana = 4;
  log(state, `Duel vs ${rival.name} — "${rival.quote}"`);
  log(state, "Your turn — play a card, then strike. Counter the last element to build the SIGIL CHAIN!");
  return state;
}

function side(name, title, glyph, life, deck) {
  return {
    name, title, glyph, life, maxLife: life, shield: 0,
    mana: 0, maxMana: 0, deck, hand: [], board: [], discard: [],
  };
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 9);
}

export function draw(s, n = 1) {
  for (let i = 0; i < n && s.deck.length; i++) s.hand.push(s.deck.pop());
}

export function canPlay(state, card) {
  const s = state.player;
  return state.phase === "player" && !state.winner &&
    card.cost <= s.mana && s.board.length < 4;
}

// Play a hand card (index) for the given side. Returns events or null.
export function playCard(state, who, handIndex) {
  const s = state[who], other = state[who === "player" ? "foe" : "player"];
  const card = s.hand[handIndex];
  if (!card || card.cost > s.mana || s.board.length >= 4 || state.winner) return null;
  s.hand.splice(handIndex, 1);
  s.mana -= card.cost;
  const unit = {
    ...card, curHp: card.hp, ready: card.keyword === "Rush",
    shieldUp: card.keyword === "Shield", undyingUsed: false, bonusAtk: 0,
  };
  // SIGIL CHAIN: countering the previous element played this turn.
  const prev = state.chain[state.chain.length - 1];
  let chained = false;
  if (prev && counters(card.element, prev.element)) {
    chained = true;
    unit.bonusAtk += state.chain.length;
    state.combo = state.chain.length + 1;
    state.bestChain = Math.max(state.bestChain, state.combo);
    if (who === "player") state.score += 100 * state.combo;
    log(state, `✦ SIGIL CHAIN x${state.combo}! ${card.name} counters ${prev.element} (+${unit.bonusAtk} ATK)`);
    if (state.combo >= 3) {
      hurtHero(state, other, 2);
      log(state, `Chain x${state.combo} burns ${other.name} for 2!`);
    }
  } else {
    state.chain = [];
    state.combo = 0;
  }
  state.chain.push({ element: card.element, name: card.name });
  s.board.push(unit);
  if (card.keyword === "Echo") { draw(s, 1); log(state, `${card.name}: Echo — draw a card.`); }
  if (card.keyword === "Mend") {
    s.life = Math.min(s.maxLife, s.life + 3);
    log(state, `${card.name}: Mend — heal 3.`);
  }
  log(state, `${s.name} plays ${card.name} (${card.atk + unit.bonusAtk}/${card.hp} ${card.keyword}).`);
  checkEnd(state);
  return { unit, chained };
}

export function hurtHero(state, s, dmg) {
  const absorbed = Math.min(s.shield, dmg);
  s.shield -= absorbed;
  s.life -= dmg - absorbed;
}

function hurtUnit(state, owner, unit, dmg) {
  if (unit.shieldUp && dmg > 0) {
    unit.shieldUp = false;
    log(state, `${unit.name}'s Shield ignores the hit!`);
    return 0;
  }
  unit.curHp -= dmg;
  if (unit.curHp <= 0) {
    if (unit.keyword === "Undying" && !unit.undyingUsed) {
      unit.undyingUsed = true;
      unit.curHp = 1;
      log(state, `${unit.name} refuses to die — Undying returns at 1!`);
    } else {
      owner.board = owner.board.filter((u) => u !== unit);
      owner.discard.push(unit);
      log(state, `${unit.name} is destroyed.`);
      return -unit.curHp; // overkill
    }
  }
  return 0;
}

// Attack: attacker board index vs target board index, or target = -1 hero.
export function attack(state, who, atkIdx, tgtIdx) {
  const s = state[who], other = state[who === "player" ? "foe" : "player"];
  const unit = s.board[atkIdx];
  if (!unit || !unit.ready || state.winner) return null;
  const taunts = other.board.filter((u) => u.keyword === "Taunt");
  unit.ready = false;
  const dmg = unit.atk + unit.bonusAtk;
  if (unit.keyword === "Burn") {
    hurtHero(state, other, 2);
    log(state, `${unit.name} burns ${other.name} for 2.`);
  }
  if (tgtIdx === -1) {
    if (taunts.length) { unit.ready = true; return null; }
    hurtHero(state, other, dmg);
    log(state, `${unit.name} strikes ${other.name} for ${dmg}!`);
    if (who === "player") state.score += dmg * 10;
  } else {
    const target = other.board[tgtIdx];
    if (!target) { unit.ready = true; return null; }
    if (taunts.length && target.keyword !== "Taunt") { unit.ready = true; return null; }
    let dealt = dmg;
    if (counters(unit.element, target.element)) {
      dealt = Math.ceil(dmg * 1.5);
      log(state, `Element counter! ${unit.element} > ${target.element} — ${dealt} damage.`);
    }
    const overkill = hurtUnit(state, other, target, dealt);
    if (overkill > 0 && unit.keyword === "Pierce") {
      hurtHero(state, other, overkill);
      log(state, `Pierce! Excess ${overkill} flows to ${other.name}.`);
    }
    if (target.curHp > 0 && other.board.includes(target)) {
      hurtUnit(state, s, unit, target.atk + target.bonusAtk);
    }
    if (who === "player") state.score += dealt * 5;
  }
  checkEnd(state);
  return { dmg };
}

export function endTurn(state) {
  if (state.winner) return;
  state.chain = []; state.combo = 0;
  if (state.phase === "player") {
    state.phase = "foe";
    startTurn(state, state.foe);
    aiTurn(state);
    if (!state.winner) {
      state.phase = "player";
      state.turn++;
      startTurn(state, state.player);
      log(state, `Your turn ${state.turn} — ${state.player.mana} mana. Build the chain!`);
    }
  }
}

function startTurn(state, s) {
  s.maxMana = Math.min(8, s.maxMana + 1);
  s.mana = s.maxMana;
  draw(s, 1);
  for (const u of s.board) u.ready = true;
}

export function aiTurn(state) {
  const foe = state.foe;
  // Play greedily: prefer chain counters, then biggest affordable card.
  let guard = 0;
  while (guard++ < 8 && !state.winner) {
    const playable = foe.hand
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.cost <= foe.mana && foe.board.length < 4)
      .sort((a, b) => {
        const prev = state.chain[state.chain.length - 1];
        const ca = prev && counters(a.c.element, prev.element) ? 10 : 0;
        const cb = prev && counters(b.c.element, prev.element) ? 10 : 0;
        return cb + b.c.atk - (ca + a.c.atk);
      });
    if (!playable.length) break;
    playCard(state, "foe", playable[0].i);
  }
  // Attack: clear taunts, trade up, else go face.
  for (let i = 0; i < foe.board.length && !state.winner; i++) {
    const unit = foe.board[i];
    if (!unit?.ready) continue;
    const tauntIdx = state.player.board.findIndex((u) => u.keyword === "Taunt");
    if (tauntIdx >= 0) { attack(state, "foe", i, tauntIdx); continue; }
    const killIdx = state.player.board.findIndex(
      (u) => u.curHp <= unit.atk + unit.bonusAtk && u.atk >= 4);
    if (killIdx >= 0 && state.rng() < 0.8) attack(state, "foe", i, killIdx);
    else attack(state, "foe", i, -1);
  }
  state.chain = []; state.combo = 0;
}

function checkEnd(state) {
  if (state.foe.life <= 0) {
    state.winner = "player";
    state.score += 1000 + state.player.life * 25 + state.bestChain * 150;
    log(state, `🏆 ${state.foe.name} falls! Score ${state.score}.`);
  } else if (state.player.life <= 0) {
    state.winner = "foe";
    log(state, `💀 ${state.foe.name} wins the duel.`);
  }
}

// Greedy auto-player used by balance tests and the demo attract mode.
export function autoPlayTurn(state) {
  let guard = 0;
  while (guard++ < 10 && !state.winner) {
    const playable = state.player.hand
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => canPlay(state, c))
      .sort((a, b) => {
        const prev = state.chain[state.chain.length - 1];
        const ca = prev && counters(a.c.element, prev.element) ? 10 : 0;
        const cb = prev && counters(b.c.element, prev.element) ? 10 : 0;
        return cb + b.c.atk + b.c.hp - (ca + a.c.atk + a.c.hp);
      });
    if (!playable.length) break;
    playCard(state, "player", playable[0].i);
  }
  for (let i = 0; i < state.player.board.length && !state.winner; i++) {
    const unit = state.player.board[i];
    if (!unit?.ready) continue;
    const tauntIdx = state.foe.board.findIndex((u) => u.keyword === "Taunt");
    if (tauntIdx >= 0) { attack(state, "player", i, tauntIdx); continue; }
    const killIdx = state.foe.board.findIndex(
      (u) => u.curHp <= unit.atk + unit.bonusAtk && u.atk >= 5);
    if (killIdx >= 0) attack(state, "player", i, killIdx);
    else attack(state, "player", i, -1);
  }
  if (!state.winner) endTurn(state);
}

export function simulate(seed, rivalIndex = 3) {
  const state = newDuel(seed, rivalIndex);
  let turns = 0;
  while (!state.winner && turns++ < 60) autoPlayTurn(state);
  return { winner: state.winner, turns, score: state.score, bestChain: state.bestChain };
}
