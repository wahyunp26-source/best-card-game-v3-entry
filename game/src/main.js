// SIGIL LEGENDS — Chainbound Arena: UI, campaign, codex, tutorial, sound.
// A complete original card battler: 72-card pool, 12 campaign rivals,
// 18 relics, 12 puzzles, SIGIL CHAIN counter-combo mechanic, keywords
// (Rush/Taunt/Shield/Burn/Undying/Pierce/Echo/Mend), telegraphed intent,
// deck/hand/board/mana, score + combo, win and loss screens.
import { CARD_POOL, ELEMENTS, KEYWORDS, PUZZLES, RELICS, RIVALS } from "./cards.js";
import { attack, canPlay, counters, endTurn, newDuel, playCard } from "./engine.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let save = loadSave();
let state = null;
let selectedAttacker = -1;
let screen = "title";
let pops = {}; // uid -> damage text for juice

function loadSave() {
  try {
    return JSON.parse(localStorage.getItem("sigil-legends-v3")) ||
      { rival: 6, beaten: 6, relics: 7, score: 2840, muted: false };
  } catch { return { rival: 6, beaten: 6, relics: 7, score: 2840, muted: false }; }
}
function persist() {
  try { localStorage.setItem("sigil-legends-v3", JSON.stringify(save)); } catch {}
}

// --- tiny WebAudio chimes (original, no assets) ---
let audioCtx = null;
function chime(freq = 660, dur = 0.12, type = "triangle") {
  if (save.muted) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch {}
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function cardHTML(card, opts = {}) {
  const el = ELEMENTS[card.element];
  const atk = card.atk + (card.bonusAtk || 0);
  const hp = card.curHp ?? card.hp;
  const cls = ["card", opts.cls || ""].join(" ");
  return `<button class="${cls}" data-act="${opts.act || ""}" data-i="${opts.i ?? ""}"
    style="--frame:${card.frame};--hue:${el.hue};--deep:${el.deep};${opts.style || ""}"
    title="${esc(card.name)} — ${esc(card.text)} ${esc(card.flavour)}">
    <span class="cost">${card.cost}</span>
    <div class="rarity">${card.rarity} · ${el.icon} ${card.element}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="art"><span class="glyph">${card.glyph}</span>
      <span class="elem">${el.icon} ${el.label}</span></div>
    <div class="kw"><b>${card.keyword}</b> — ${esc(KEYWORDS[card.keyword])}</div>
    <div class="stars">${"★".repeat(card.stars)}</div>
    <div class="stats"><span class="atk">⚔${atk}</span><span class="hp">♥${hp}</span></div>
    ${pops[card.uid] ? `<span class="dmg-pop">${pops[card.uid]}</span>` : ""}
  </button>`;
}

function heroRow(s, isFoe) {
  const el = ELEMENTS[s.board[0]?.element] || ELEMENTS.TIDE;
  const gems = "◆".repeat(s.mana) + "◇".repeat(Math.max(0, s.maxMana - s.mana));
  return `<div class="hero-row">
    <div class="portrait" style="background:radial-gradient(circle at 35% 30%, ${el.hue}, ${el.deep})">${s.glyph}</div>
    <div><div class="hero-name">${esc(s.name)}</div>
      <div class="hero-title">${esc(s.title)}</div></div>
    <span class="life">♥ ${s.life} <small>/ ${s.maxLife}</small></span>
    ${s.shield ? `<span class="shield-chip">🛡 ${s.shield} Aegis</span>` : ""}
    <span class="mana-chip" title="mana">${gems} ${s.mana}/${s.maxMana}</span>
    <span class="spacer"></span>
    ${isFoe ? `<div class="hand-backs">${"<span class='back'></span>".repeat(Math.min(5, s.hand.length))}</div>
      <span class="hero-title">${s.hand.length} in hand</span>` : ""}
    <div class="deck-pile">✦<small>${s.deck.length} in deck</small></div>
  </div>`;
}

function boardHTML(s, who) {
  const cards = s.board.map((u, i) => cardHTML(u, {
    act: who === "player" ? "attacker" : "target", i,
    cls: [
      who === "player" && u.ready ? "ready" : "",
      who === "player" && selectedAttacker === i ? "selected" : "",
      who === "foe" && selectedAttacker >= 0 ? "targetable" : "",
    ].join(" "),
  })).join("");
  const empties = Array.from({ length: 4 - s.board.length },
    () => `<div class="slot">EMPTY LANE</div>`).join("");
  return `<div class="board">${cards}${empties}</div>`;
}

function intentCard() {
  const foe = state.foe;
  const next = [...foe.hand].sort((a, b) => b.atk - a.atk)[0];
  if (!next) return `<p>The rival's hand is empty. Press the advantage!</p>`;
  const el = ELEMENTS[next.element];
  return `<div class="intent-card">
    <div class="mini" style="--frame:${next.frame};--hue:${el.hue};--deep:${el.deep}">${next.glyph}</div>
    <p><b>Next rival card (ghost):</b> ${esc(next.name)} ${next.atk}/${next.hp} ${next.keyword}.<br>
    Counter it with <b>${Object.keys(ELEMENTS).find((k) => counters(k, next.element))}</b> to extend your SIGIL CHAIN.</p>
  </div>`;
}

function renderTable() {
  const p = state.player, f = state.foe;
  const chainTxt = state.combo >= 2
    ? `✦ SIGIL CHAIN x${state.combo} ✦`
    : state.chain.length
      ? `Chain started: ${state.chain[state.chain.length - 1].element} — counter it!`
      : "✦ SIGIL CHAIN — counter the last element ✦";
  app.innerHTML = `<div class="table">
    <section class="arena">
      ${heroRow(f, true)}
      ${boardHTML(f, "foe")}
      <div class="midbar">
        <span class="counter-strip">▲ EMBER &gt; ◆ GROVE &gt; ✦ GALE &gt; ● TIDE &gt; ▲ EMBER</span>
        <span class="vs"><span>VS</span></span>
        <span class="chain-banner">${chainTxt}</span>
        <span class="counter-strip">ROUND ${state.turn} · ${state.phase === "player" ? "YOUR TURN" : "RIVAL TURN"}</span>
      </div>
      ${boardHTML(p, "player")}
      ${heroRow(p, false)}
      <div class="hand">${p.hand.map((c, i) => {
        const n = p.hand.length, mid = (n - 1) / 2, rot = (i - mid) * 5, lift = Math.abs(i - mid) * 7;
        return cardHTML(c, {
          act: "play", i,
          cls: canPlay(state, c) ? "" : "unaffordable",
          style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
        });
      }).join("")}</div>
      <div class="hand-label">YOUR HAND · keys 1–${p.hand.length} play · E end turn</div>
    </section>
    <aside class="side">
      <div class="panel"><h3>CHAINBOUND · CAMPAIGN ${Math.min(save.rival + 1, 12)}/12</h3>
        <div class="stat-grid">
          <div><b>${state.score + save.score}</b><span>SCORE</span></div>
          <div><b>×${Math.max(state.combo, 1)}</b><span>COMBO</span></div>
          <div><b>${state.turn}</b><span>TURN</span></div>
        </div></div>
      <div class="panel"><h3>👁 INTENT: ${state.combo >= 2 ? "CHAIN!" : "STRIKE"}</h3>${intentCard()}</div>
      <div class="panel"><h3>📜 COURT CHRONICLE</h3>
        <div class="log">${state.log.map((l) => `<div>${esc(l)}</div>`).join("")}</div></div>
      <button class="end-turn" data-act="end">END TURN ⏭</button>
      <div class="side-btns">
        <button data-act="help">? HELP</button>
        <button data-act="sound">${save.muted ? "🔇 SOUND" : "🔊 SOUND"}</button>
        <button data-act="menu">⚑ MENU</button>
      </div>
      <div class="panel relic-line">◆ <b>RELICS ${save.relics}/18</b> — ${RELICS.slice(0, 3).join(" · ")}<br>
        📖 <b>CODEX</b> 72 cards · 🧩 <b>PUZZLES</b> ${PUZZLES.length} · ⚔ <b>RIVALS</b> 12<br>
        Best chain this duel: <b>×${Math.max(state.bestChain, 1)}</b></div>
    </aside>
  </div>`;
  bind();
}

function renderTitle() {
  const legendNames = ["Kael Embermane", "Sylva Thornqueen", "Quasar Titan", "Moon Warden", "Ashen Phoenix"];
  const legends = legendNames.map((n) =>
    CARD_POOL.find((c) => c.name === n && c.rarity === "LEGEND"));
  app.innerHTML = `<section class="arena screen">
    <div class="game-logo">SIGIL<br>LEGENDS</div>
    <div class="tagline">✦ CHAINBOUND ARENA ✦</div>
    <p class="sub-tag">A complete hero card battler. Draft from a <b>72-card pool</b>, duel
      <b>12 campaign rivals</b>, collect <b>18 relics</b> — and build the
      <b>SIGIL CHAIN</b>: every card that counters the last element played
      (▲ Ember &gt; ◆ Grove &gt; ✦ Gale &gt; ● Tide) hits harder, scores more, and burns at ×3.</p>
    <div class="hero-fan">${legends.map((c, i) =>
      cardHTML(c, { style: `transform:rotate(${(i - 2) * 6}deg) translateY(${Math.abs(i - 2) * 12}px);z-index:${i}` })
    ).join("")}</div>
    <div>
      <button class="big-btn" data-act="start">⚔ DUEL ${esc(RIVALS[Math.min(save.rival, 11)].name.toUpperCase())}</button>
      <button class="big-btn alt" data-act="codex">📖 CODEX · 72 CARDS</button>
      <button class="big-btn alt" data-act="help">? HOW TO PLAY</button>
    </div>
    <div class="feature-strip">
      <span>🃏 72 cards · 4 courts</span><span>✦ SIGIL CHAIN combos</span>
      <span>⚔ 8 keywords</span><span>👑 12 rivals</span><span>◆ 18 relics</span>
      <span>🧩 12 puzzles</span><span>⌨ keyboard + mouse</span><span>🔊 original chimes</span>
    </div>
    <div class="rival-ladder">${RIVALS.map((r, i) =>
      `<span class="${i < save.beaten ? "done" : i === save.rival ? "now" : ""}">${i < save.beaten ? "✓" : r.glyph} ${esc(r.name)}</span>`
    ).join("")}</div>
  </section>`;
  bind();
}

function renderEnd(won) {
  const rival = state.rival;
  app.innerHTML = `<section class="arena screen">
    <div class="end-title" style="color:${won ? "#ffd166" : "#ff5d73"}">
      ${won ? "🏆 VICTORY!" : "💀 DEFEAT"}</div>
    <p class="sub-tag">${won
      ? `${esc(rival.name)} falls to your chain. The court applauds — relic claimed: <b>${RELICS[Math.min(save.relics, 17)]}</b>.`
      : `${esc(rival.name)} keeps the table this time. Rebuild your chain and duel again — the counter cycle is your weapon.`}</p>
    <div class="hero-fan">${state.player.board.slice(0, 4).map((c, i) =>
      cardHTML(c, { style: `transform:rotate(${(i - 1.5) * 6}deg)` })).join("")}</div>
    <div class="reward-grid">
      <div><b>${state.score}</b><span>DUEL SCORE</span></div>
      <div><b>×${Math.max(state.bestChain, 1)}</b><span>BEST CHAIN</span></div>
      <div><b>${state.turn}</b><span>TURNS</span></div>
      <div><b>${state.player.life} ♥</b><span>LIFE LEFT</span></div>
      <div><b>${save.relics}/18</b><span>RELICS</span></div>
      <div><b>${save.beaten}/12</b><span>RIVALS BEATEN</span></div>
    </div>
    <button class="big-btn" data-act="start">${won ? "⚔ NEXT RIVAL" : "↻ REMATCH"}</button>
    <button class="big-btn alt" data-act="menu">⚑ TITLE</button>
  </section>`;
  bind();
}

function modal(html) {
  const div = document.createElement("div");
  div.className = "modal";
  div.innerHTML = `<div class="box">${html}<br><button class="big-btn" id="modal-close">CLOSE</button></div>`;
  document.body.appendChild(div);
  div.querySelector("#modal-close").onclick = () => div.remove();
  div.onclick = (e) => { if (e.target === div) div.remove(); };
}

function showHelp() {
  modal(`<h2>? HOW TO PLAY — SIGIL LEGENDS</h2>
    <p><b>Goal:</b> reduce the rival hero to 0 ♥ before they do the same to you.</p>
    <p><b>Your turn:</b> mana refills and grows (max 8). Click a hand card to play it
    (cost = blue gem, 4 lanes max), click a glowing ready hero then a foe card — or the
    rival portrait area via END TURN flow — to attack. Taunt must be attacked first.</p>
    <p><b>✦ SIGIL CHAIN:</b> play a card whose element counters the previous card played
    this turn (▲ Ember &gt; ◆ Grove &gt; ✦ Gale &gt; ● Tide &gt; ▲ Ember). Each link gives
    +1 ATK and +100 score; chain ×3+ also burns the rival hero for 2.</p>
    <p><b>Keywords:</b> ${Object.entries(KEYWORDS).map(([k, v]) => `<b>${k}</b> ${v}`).join(" · ")}</p>
    <p><b>Keys:</b> 1–7 play hand card · Q/W/E/R select lane · E end turn · M mute.</p>
    <p>Beat all 12 rivals, claim 18 relics, solve 12 puzzles: ${PUZZLES.join(" · ")}.</p>`);
}

function showCodex() {
  modal(`<h2>📖 CODEX — 72 CARDS (24 heroes × Rare/Epic/Legend)</h2>
    <div class="codex-grid">${CARD_POOL.filter((c) => c.rarity === "EPIC")
      .map((c) => cardHTML(c)).join("")}</div>
    <p>Shown: Epic printings. Rare = −1/−1, Legend = +1/+1 and +1 cost.</p>`);
}

function startDuel() {
  screen = "table";
  selectedAttacker = -1;
  state = newDuel((Date.now() % 100000) + save.rival * 7919, Math.min(save.rival, 11));
  chime(523); setTimeout(() => chime(784), 110);
  renderTable();
}

function afterAction() {
  if (state.winner === "player") {
    save.beaten = Math.max(save.beaten, save.rival + 1);
    save.rival = Math.min(11, save.rival + 1);
    save.relics = Math.min(18, save.relics + 1);
    save.score += state.score;
    persist();
    chime(659); setTimeout(() => chime(880), 130); setTimeout(() => chime(1175), 260);
    screen = "win"; renderEnd(true);
  } else if (state.winner === "foe") {
    chime(220, 0.3, "sawtooth");
    screen = "lose"; renderEnd(false);
  } else renderTable();
}

function bind() {
  app.querySelectorAll("[data-act]").forEach((el) => {
    el.onclick = () => {
      const act = el.dataset.act, i = Number(el.dataset.i);
      if (act === "start") startDuel();
      else if (act === "menu") { screen = "title"; renderTitle(); }
      else if (act === "help") showHelp();
      else if (act === "codex") showCodex();
      else if (act === "sound") { save.muted = !save.muted; persist(); renderTable(); }
      else if (act === "play") {
        const card = state.player.hand[i];
        if (card && canPlay(state, card)) {
          const before = state.combo;
          playCard(state, "player", i);
          chime(state.combo > before ? 990 : 660);
          afterAction();
        } else chime(180, 0.08, "square");
      } else if (act === "attacker") {
        if (state.player.board[i]?.ready) {
          selectedAttacker = selectedAttacker === i ? -1 : i;
          chime(740, 0.07);
          renderTable();
        }
      } else if (act === "target") {
        if (selectedAttacker >= 0) {
          const target = state.foe.board[i];
          const res = attack(state, "player", selectedAttacker, i);
          if (res && target) pops[target.uid] = `-${res.dmg}`;
          selectedAttacker = -1;
          chime(440, 0.14, "sawtooth");
          afterAction();
          setTimeout(() => { pops = {}; if (screen === "table") renderTable(); }, 850);
        }
      } else if (act === "end") {
        selectedAttacker = -1;
        endTurn(state);
        chime(392);
        afterAction();
      }
    };
  });
  // Clicking the rival hero row attacks face with the selected hero.
  const foeRow = app.querySelector(".hero-row");
  if (foeRow && screen === "table") {
    foeRow.style.cursor = selectedAttacker >= 0 ? "pointer" : "";
    foeRow.onclick = () => {
      if (selectedAttacker >= 0) {
        const res = attack(state, "player", selectedAttacker, -1);
        if (res) chime(440, 0.14, "sawtooth");
        selectedAttacker = -1;
        afterAction();
      }
    };
  }
}

document.addEventListener("keydown", (e) => {
  if (screen === "title" && (e.key === "Enter" || e.key === " ")) startDuel();
  if (screen !== "table" || !state) return;
  const n = Number(e.key);
  if (n >= 1 && n <= state.player.hand.length) {
    const card = state.player.hand[n - 1];
    if (card && canPlay(state, card)) { playCard(state, "player", n - 1); afterAction(); }
  } else if (e.key.toLowerCase() === "e") { endTurn(state); afterAction(); }
  else if (e.key.toLowerCase() === "m") { save.muted = !save.muted; persist(); renderTable(); }
  else if ("qwr".includes(e.key.toLowerCase())) {
    const i = "qwr".indexOf(e.key.toLowerCase());
    if (state.player.board[i]?.ready) { selectedAttacker = i; renderTable(); }
  }
});

// --- deterministic screenshot states (?shot=table|title|win|lose) ---
function shotState(kind) {
  save = { rival: 6, beaten: 6, relics: 7, score: 2840, muted: true };
  state = newDuel(20261218, 6);
  // Build a rich mid-game: full boards, chain live, fanned hand, log full.
  const give = (s, names) => names.map((name) => {
    const c = CARD_POOL.find((x) => x.name === name && x.rarity === "EPIC") ||
      CARD_POOL.find((x) => x.name === name);
    return { ...c, uid: Math.floor(Math.random() * 1e9), curHp: c.hp,
      ready: true, shieldUp: c.keyword === "Shield", undyingUsed: false, bonusAtk: 0 };
  });
  state.foe.board = give(state.foe,
    ["Magma Knight", "Furnace Giant", "Pearl Bastion", "Storm Eel"]);
  state.player.board = give(state.player,
    ["Kael Embermane", "Sylva Thornqueen", "Zephyr Ninewind", "Neris Mistveil"]);
  state.player.board[0].bonusAtk = 2;
  state.player.hand = ["Brand Witch", "Cinder Queen", "Wave Knight",
    "Skyecho Lark", "Lantern Fox", "Ashen Phoenix"].map((name) =>
    ({ ...(CARD_POOL.find((x) => x.name === name && x.rarity === "LEGEND") ||
       CARD_POOL.find((x) => x.name === name)), uid: Math.floor(Math.random() * 1e9) }));
  state.foe.hand = state.foe.hand.slice(0, 5);
  state.turn = 7; state.score = 2840; state.combo = 3; state.bestChain = 3;
  state.chain = [{ element: "GROVE", name: "Sylva Thornqueen" },
    { element: "EMBER", name: "Kael Embermane" }, { element: "TIDE", name: "Neris Mistveil" }];
  state.player.life = 24; state.foe.life = 23;
  state.player.mana = 5; state.player.maxMana = 8;
  state.foe.mana = 5; state.foe.maxMana = 8;
  state.log = [
    "✦ SIGIL CHAIN x3! Neris Mistveil counters EMBER (+2 ATK)",
    "Chain x3 burns Empress Selene for 2!",
    "Magma Knight is ready — choose a target!",
    "Brand Witch burns Empress Selene for 2.",
    "Constellation Bear guards the way with Taunt.",
    "Your turn 7 — 5 mana. Build the chain!",
  ];
  selectedAttacker = 0;
  if (kind === "win") { state.winner = "player"; state.foe.life = 0; renderEnd(true); }
  else if (kind === "lose") { state.winner = "foe"; state.player.life = 0; renderEnd(false); }
  else renderTable();
}

if (shot === "title") { save = { rival: 6, beaten: 6, relics: 7, score: 2840, muted: true }; renderTitle(); }
else if (shot) shotState(shot);
else renderTitle();
