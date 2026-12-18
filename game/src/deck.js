// deck.js — the four constellations, the card pool, and dealing.
// Suits differ by colour AND shape so a thumbnail still reads:
//   ember ▲ (orange triangle) · tide ● (blue disc)
//   grove ◆ (green diamond)   · star ★ (gold star, beats every shield)

export const SUITS = {
  ember: { glyph: '▲', label: 'Ember', beats: 'grove' },
  grove: { glyph: '◆', label: 'Grove', beats: 'tide' },
  tide:  { glyph: '●', label: 'Tide',  beats: 'ember' },
  star:  { glyph: '★', label: 'Star',  beats: null },
};

// [value, cost, name] per suit — names are original to Starfall Duel.
const POOL = {
  ember: [[2,1,'Cinder Spark'],[3,1,'Ember Fox'],[4,2,'Forge Serpent'],[5,2,'Pyre Herald'],[6,3,'Magma Titan'],[8,3,'Sunfall Phoenix']],
  tide:  [[2,1,'Puddle Sprite'],[3,1,'Tide Runner'],[4,2,'Reef Guardian'],[5,2,'Moonlit Kraken'],[6,3,'Abyss Leviathan'],[8,3,'Tsunami Queen']],
  grove: [[2,1,'Acorn Scout'],[3,1,'Thorn Dryad'],[4,2,'Bramble Knight'],[5,2,'Elder Treant'],[6,3,'Verdant Colossus'],[8,3,'Worldroot Ancient']],
  star:  [[3,2,'Falling Star'],[4,2,'Comet Rider'],[5,3,'Nova Oracle'],[7,3,'Supernova']],
};

// Small deterministic RNG so ?seed= screenshots and playtests repeat exactly.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let nextId = 1;
export function buildDeck(rng) {
  const cards = [];
  for (const [suit, rows] of Object.entries(POOL)) {
    for (const [value, cost, name] of rows) {
      cards.push({ id: nextId++, suit, value, cost, name });
      if (cost === 1) cards.push({ id: nextId++, suit, value, cost, name }); // cheap cards come in pairs
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// True when `card` counters a shield of `shieldSuit` (+3 damage).
// Star cards counter every shield; nothing counters a star shield except star.
export function counters(card, shieldSuit) {
  if (!shieldSuit) return false;
  if (card.suit === 'star') return true;
  return SUITS[card.suit].beats === shieldSuit;
}

// Damage a card would deal right now, given combo chain and target shield.
export function previewDamage(card, shieldSuit, chainSuit, chainCount) {
  let dmg = card.value;
  if (counters(card, shieldSuit)) dmg += 3;
  if (chainSuit === card.suit && chainCount > 0) dmg += 2 * chainCount;
  return dmg;
}
