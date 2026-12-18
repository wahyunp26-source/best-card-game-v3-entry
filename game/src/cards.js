// SIGIL LEGENDS — Chainbound Arena: card pool, rivals, relics.
// 24 original heroes x 3 rarity printings = a real 72-card pool, plus
// 12 campaign rivals, 18 relics and 12 codex puzzles. All names, art
// glyphs and rules are original to this game.

export const ELEMENTS = {
  EMBER: { icon: "▲", beats: "GROVE", hue: "#ff7a3c", deep: "#7a1e05", label: "Ember Court" },
  GROVE: { icon: "◆", beats: "GALE", hue: "#57d977", deep: "#0d4d24", label: "Grove Court" },
  GALE: { icon: "✦", beats: "TIDE", hue: "#c792ff", deep: "#3d1470", label: "Gale Court" },
  TIDE: { icon: "●", beats: "EMBER", hue: "#4cc9f0", deep: "#073b5c", label: "Tide Court" },
};

export const KEYWORDS = {
  Rush: "Can attack the turn it is played.",
  Taunt: "Enemies must attack this first.",
  Shield: "Ignores the first damage it takes.",
  Burn: "Burns the enemy hero for 2 when it attacks.",
  Undying: "Returns once with 1 health.",
  Pierce: "Excess damage flows to the enemy hero.",
  Echo: "Draw a card when played.",
  Mend: "Heals your hero for 3 when played.",
};

// [name, title, element, glyph, cost, atk, hp, keyword, flavour]
const HEROES = [
  ["Kael Embermane", "Flame Duelist", "EMBER", "♞", 5, 6, 5, "Rush", "His mane is a banner the wind fears."],
  ["Brand Witch", "Ash Reader", "EMBER", "♟", 3, 4, 3, "Burn", "She reads tomorrow in cooling ash."],
  ["Magma Knight", "Oath of Cinders", "EMBER", "♜", 4, 4, 6, "Taunt", "Ready — choose a target."],
  ["Ashen Phoenix", "Second Pyre", "EMBER", "♝", 6, 7, 5, "Undying", "Death is only a rehearsal."],
  ["Cinder Queen", "Duchess of Coals", "EMBER", "♛", 5, 5, 6, "Burn", "Every ember pays her rent."],
  ["Furnace Giant", "Kiln Walker", "EMBER", "♜", 5, 5, 7, "Taunt", "The kiln walks so the city sleeps."],
  ["Sylva Thornqueen", "Verdant Sovereign", "GROVE", "♛", 6, 5, 8, "Mend", "The forest kneels, then rises armed."],
  ["Elder Echo", "Voice of Roots", "GROVE", "♝", 4, 3, 5, "Echo", "Old roots remember every duel."],
  ["Hollow Stag", "Antlered Omen", "GROVE", "♞", 4, 4, 5, "Undying", "Its shadow arrives before it does."],
  ["Thorn Lancer", "Hedge Knight", "GROVE", "♟", 3, 4, 3, "Pierce", "One lance, one gap in the hedge."],
  ["Canopy Titan", "Roof of the World", "GROVE", "♜", 6, 6, 8, "Taunt", "Birds nest in its pauldrons."],
  ["Mist Heron", "Quiet Fisher", "GROVE", "♝", 3, 3, 4, "Mend", "It fishes for drowned names."],
  ["Zephyr Ninewind", "Storm Herald", "GALE", "♜", 5, 5, 5, "Echo", "Nine winds argue inside one cloak."],
  ["Skyecho Lark", "Dawn Herald", "GALE", "♟", 2, 2, 2, "Rush", "First song, first strike."],
  ["Mirrorwing", "Glass Tempest", "GALE", "♝", 4, 3, 4, "Shield", "It reflects the blow it fears."],
  ["Storm Eel", "Cloud Serpent", "GALE", "♞", 5, 5, 3, "Pierce", "Poison — 2 attack damage."],
  ["Glimmer Witch", "Star Glint", "GALE", "♛", 4, 4, 4, "Echo", "Draw 3, next card costs 1 less."],
  ["Quasar Titan", "Starfall Giant", "GALE", "♜", 7, 8, 7, "Shield", "A star that learned to walk."],
  ["Neris Mistveil", "Fog Assassin", "TIDE", "♝", 4, 5, 3, "Rush", "The fog signs her work."],
  ["Tidebound Revenant", "Undying Sailor", "TIDE", "♟", 4, 3, 5, "Undying", "Refuses to die — returns at 1."],
  ["Moon Warden", "Guardian of Gates", "TIDE", "♜", 5, 5, 7, "Taunt", "The sunken gate stays shut."],
  ["Wave Knight", "Tidebound Lance", "TIDE", "♞", 4, 4, 5, "Shield", "Shield — ignores the first hit."],
  ["Lantern Fox", "Guide of Drowned Roads", "TIDE", "♟", 2, 1, 3, "Echo", "Draw a card. Follow the light."],
  ["Pearl Bastion", "Sunken Bulwark", "TIDE", "♜", 3, 1, 6, "Taunt", "Guard. Thorns. Patience."],
];

const RARITIES = [
  { name: "RARE", stars: 3, bonus: 0, frame: "#4cc9f0" },
  { name: "EPIC", stars: 4, bonus: 1, frame: "#c792ff" },
  { name: "LEGEND", stars: 5, bonus: 2, frame: "#ffd166" },
];

export const CARD_POOL = [];
for (const [name, title, element, glyph, cost, atk, hp, keyword, flavour] of HEROES) {
  for (const rarity of RARITIES) {
    CARD_POOL.push({
      id: `${name}-${rarity.name}`.toLowerCase().replace(/[^a-z]+/g, "-"),
      name, title, element, glyph, keyword, flavour,
      rarity: rarity.name, stars: rarity.stars, frame: rarity.frame,
      cost: cost + (rarity.bonus > 1 ? 1 : 0),
      atk: atk + rarity.bonus,
      hp: hp + rarity.bonus,
      text: `${keyword} — ${KEYWORDS[keyword]}`,
    });
  }
}

export const RIVALS = [
  ["Pippa Emberwick", "Novice of the Kiln", "EMBER", "♟", 18],
  ["Madame Verdant", "Duchess of the Grove", "GROVE", "♛", 20],
  ["The Warden", "Guardian of the Sunken Gate", "TIDE", "♜", 22],
  ["Captain Ninewind", "Pirate of the Gale", "GALE", "♞", 22],
  ["Drowned Dealer", "the Smouldering", "EMBER", "♝", 24],
  ["Sister Thornveil", "Abbess of Hedges", "GROVE", "♝", 24],
  ["Empress Selene", "Sovereign of Senja · Starfall", "GALE", "♛", 26],
  ["Old Man Tide", "Keeper of Four Tides", "TIDE", "♜", 26],
  ["Vex Cinderhand", "Chainbreaker", "EMBER", "♞", 28],
  ["Queen of Roots", "Verdant Tyrant", "GROVE", "♛", 28],
  ["The Quasar Judge", "Voice of the Star Court", "GALE", "♜", 30],
  ["SIGIL PRIME", "The Table Itself", "TIDE", "♚", 32],
].map(([name, title, element, glyph, life], i) => ({
  name, title, element, glyph, life, tier: i + 1,
  quote: [
    "Warm up. The chain is watching.",
    "Grow, or be compost.",
    "The gate does not open for tourists.",
    "Catch me if the wind lets you.",
    "Every card burns. Mine burn brighter.",
    "Mind the thorns, dear.",
    "The court is in session.",
    "Four tides. One keeper.",
    "Chains break. Mine bite.",
    "Roots always win in the end.",
    "Judgement is a kind of weather.",
    "You are a card. I am the table.",
  ][i],
}));

export const RELICS = [
  "Brass Compass", "Flip Bell", "Golden Chain-Link", "Ember Heart", "Tide Pearl",
  "Grove Seed", "Gale Feather", "Sigil Lens", "Warden's Key", "Phoenix Ash",
  "Moon Mirror", "Thorn Crown", "Star Chart", "Kiln Heart", "Fog Lantern",
  "Root Anchor", "Quasar Shard", "Prime Sigil",
];

export const PUZZLES = [
  "Win with a chain of x3", "Win without losing a hero", "Pierce for lethal",
  "Burn the hero twice", "Echo three times", "Taunt wall: 3 guards",
  "Undying comeback", "Counter every element", "Win at 1 life",
  "Full board of Legends", "Chain x5 finisher", "Beat SIGIL PRIME",
];
