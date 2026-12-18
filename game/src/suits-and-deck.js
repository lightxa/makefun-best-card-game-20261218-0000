// The four storm suits of Galehaven, the counter wheel between them, and the 40-card deck.
// Every suit is told apart by colour AND shape: Gale is a teal spiral, Tide a blue wave,
// Ember an orange flame, Stone a gold diamond. The wheel reads clockwise: Gale scatters Tide,
// Tide douses Ember, Ember cracks Stone, Stone anchors Gale. A countering suit gains +3 power.

export const SUITS = [
  { id: 'gale', name: 'GALE', color: '#2fd4c4', deep: '#0e5f58', beats: 'tide', verb: 'scatters' },
  { id: 'tide', name: 'TIDE', color: '#3fa9f5', deep: '#144a7d', beats: 'ember', verb: 'douses' },
  { id: 'ember', name: 'EMBER', color: '#ff8a3d', deep: '#8a3c10', beats: 'stone', verb: 'cracks' },
  { id: 'stone', name: 'STONE', color: '#f2c94c', deep: '#7d5c10', beats: 'gale', verb: 'anchors' },
];

export const suitById = (id) => SUITS.find((suit) => suit.id === id);
export const suitThatBeats = (id) => SUITS.find((suit) => suit.beats === id);
export const countersSuit = (attackerId, defenderId) => suitById(attackerId)?.beats === defenderId;

// Costed tool cards: played for wind before your clash card, each one a priced decision.
export const TOOL_CARDS = [
  { tool: 'lantern', name: 'LANTERN', cost: 1, lines: ['Reveal the rival', 'card exactly'] },
  { tool: 'anchor', name: 'ANCHOR', cost: 2, lines: ['Cancel rival counter', 'bonus, heal 2'] },
  { tool: 'gust', name: 'GUST', cost: 1, lines: ['Discard your hand,', 'draw 5 fresh'] },
  { tool: 'bell', name: 'STORM BELL', cost: 2, lines: ['Double your combo', 'bonuses this clash'] },
];

const VALUE_NAMES = ['', 'Drift', 'Ripple', 'Squall', 'Breaker', 'Tempest', 'Maelstrom', 'Cyclone', 'Leviathan', 'Worldstorm'];

/** Wind cost of a suit card: cheap low cards, pricey storm cards. */
export function windCostOf(card) {
  if (card.tool) return card.cost;
  return card.value <= 3 ? 1 : card.value <= 6 ? 2 : 3;
}

/** Strength band the rival telegraphs: LOW 1-3, MID 4-6, HIGH 7-9. */
export function strengthBandOf(card) {
  if (card.tool) return 'TOOL';
  return card.value <= 3 ? 'LOW' : card.value <= 6 ? 'MID' : 'HIGH';
}

/** A fresh shuffled 40-card deck: four suits of 1..9 plus the four tool cards. */
export function buildShuffledDeck(random) {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= 9; value += 1) {
      deck.push({ suit: suit.id, value, name: `${suit.name} ${VALUE_NAMES[value]}` });
    }
  }
  for (const tool of TOOL_CARDS) deck.push({ ...tool, suit: 'tool', value: 0 });
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Deterministic seeded random so a seed always deals the same duel. */
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
