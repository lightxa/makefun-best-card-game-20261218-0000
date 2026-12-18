// The three rival captains of Galehaven and how each one chooses a card. Every captain
// telegraphs an intent (suit plus strength band) before you play, so their choice can be
// read and countered. Bram plays his biggest Ember. Sella reads the suit you favour and
// counters it. Admiral Voss reads you too, hoards his storm cards, and rings his tools.

import { countersSuit, suitThatBeats, windCostOf } from './suits-and-deck.js';

export const CAPTAINS = [
  {
    id: 'bram', name: 'CAPTAIN BRAM', title: 'the Ember Brute', color: '#ff8a3d',
    readsYou: false, hoards: false, usesTools: false, favouriteSuit: 'ember',
    boast: 'Bram slams his biggest flame down and dares you to douse it.',
  },
  {
    id: 'sella', name: 'CAPTAIN SELLA', title: 'who reads you back', color: '#3fa9f5',
    readsYou: true, hoards: false, usesTools: false, favouriteSuit: 'tide',
    boast: 'Sella watches the suit you love and answers with its counter.',
  },
  {
    id: 'voss', name: 'ADMIRAL VOSS', title: 'the Storm Ledger', color: '#f2c94c',
    readsYou: true, hoards: true, usesTools: true, favouriteSuit: 'stone',
    boast: 'Voss counts your habits, saves his nines, and spends tools like coin.',
  },
];

/** The suit the player has played most this duel, or null before any clash. */
export function playerFavouriteSuit(duel) {
  let best = null;
  let bestCount = 0;
  for (const [suit, count] of Object.entries(duel.playerSuitCounts)) {
    if (count > bestCount) { best = suit; bestCount = count; }
  }
  return best;
}

/**
 * Choose the rival card for this clash from their hand. Returns the hand index.
 * The choice is made before the player plays; only its suit and band are telegraphed.
 */
export function chooseRivalCard(duel, random) {
  const captain = duel.captain;
  const playable = duel.rivalHand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => !card.tool && windCostOf(card) <= duel.rivalWind);
  if (playable.length === 0) return -1;

  const score = ({ card }) => {
    let points = card.value + random() * 1.5;
    if (card.suit === captain.favouriteSuit) points += 2;
    if (captain.readsYou) {
      const favourite = playerFavouriteSuit(duel);
      if (favourite && countersSuit(card.suit, favourite)) points += 4;
      if (favourite && card.suit === suitThatBeats(favourite).id) points += 1;
    }
    if (captain.hoards && card.value >= 8 && duel.playerLife > 10) points -= 5;
    if (duel.rivalLife <= 6) points += card.value * 0.6; // desperate captains swing hard
    return points;
  };
  playable.sort((a, b) => score(b) - score(a));
  return playable[0].index;
}

/** Whether the captain spends a tool this clash (only Voss does), and which hand index. */
export function chooseRivalTool(duel) {
  if (!duel.captain.usesTools) return -1;
  const index = duel.rivalHand.findIndex(
    (card) => card.tool && (card.tool === 'anchor' || card.tool === 'bell') && windCostOf(card) <= duel.rivalWind - 1,
  );
  return duel.clashNumber >= 3 ? index : -1;
}
