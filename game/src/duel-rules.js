// The duel rules of Galehaven. Each clash the rival captain secretly commits a card and
// telegraphs its suit and strength band; you answer with one card of your own, paying its
// wind cost. Three combo axes stack on the printed value: COUNTER (your suit beats theirs),
// CHAIN (same suit as your last card) and ECHO (same value as theirs). The higher total
// deals the difference as damage. Tool cards are spent for wind before you commit.

import { buildShuffledDeck, countersSuit, strengthBandOf, windCostOf } from './suits-and-deck.js';
import { chooseRivalCard, chooseRivalTool } from './rival-captains.js';
import { relicBonuses } from './campaign-docks.js';

export const PHASE_COMMIT = 'commit'; // rival intent shown, waiting for your card
export const PHASE_REVEAL = 'reveal'; // both cards face up, bonuses and damage shown
export const PHASE_OVER = 'over';

/** Start a duel at a dock: fresh decks, full hands, rival intent telegraphed. */
export function startDuel(campaign, dock, random) {
  const bonuses = relicBonuses(campaign);
  const duel = {
    campaign, dock, captain: dock.captain, bonuses, random,
    playerLife: bonuses.maxLife, playerMaxLife: bonuses.maxLife,
    rivalLife: dock.rivalLife, rivalMaxLife: dock.rivalLife,
    playerDeck: buildShuffledDeck(random), rivalDeck: buildShuffledDeck(random),
    playerHand: [], rivalHand: [], playerWind: 4, rivalWind: 4,
    phase: PHASE_COMMIT, clashNumber: 0,
    rivalCommitted: null, rivalIntent: null, rivalToolPlayed: null,
    playerPlayed: null, lastResult: null,
    playerLastSuit: null, rivalLastSuit: null, chainStreak: 0,
    playerSuitCounts: {}, lanternLit: false, anchorDown: false, bellRung: false,
    message: dock.captain.boast,
  };
  drawUpTo(duel, 'player');
  drawUpTo(duel, 'rival');
  commitRivalCard(duel);
  return duel;
}

function drawUpTo(duel, side) {
  const hand = side === 'player' ? duel.playerHand : duel.rivalHand;
  const deck = side === 'player' ? duel.playerDeck : duel.rivalDeck;
  const size = side === 'player' ? duel.bonuses.handSize : 5;
  while (hand.length < size) {
    if (deck.length === 0) deck.push(...buildShuffledDeck(duel.random));
    hand.push(deck.pop());
  }
}

/** The captain commits a card in secret and telegraphs suit plus strength band. */
export function commitRivalCard(duel) {
  duel.clashNumber += 1;
  duel.lanternLit = false;
  duel.anchorDown = false;
  duel.bellRung = false;
  duel.rivalToolPlayed = null;
  const toolIndex = chooseRivalTool(duel);
  if (toolIndex >= 0) {
    const [tool] = duel.rivalHand.splice(toolIndex, 1);
    duel.rivalWind -= windCostOf(tool);
    duel.rivalToolPlayed = tool;
    drawUpTo(duel, 'rival');
  }
  const index = chooseRivalCard(duel, duel.random);
  duel.rivalCommitted = index >= 0 ? duel.rivalHand.splice(index, 1)[0] : { suit: 'stone', value: 1, name: 'STONE Drift' };
  duel.rivalIntent = { suit: duel.rivalCommitted.suit, band: strengthBandOf(duel.rivalCommitted) };
  duel.rivalWind -= windCostOf(duel.rivalCommitted);
  duel.phase = PHASE_COMMIT;
  duel.playerPlayed = null;
}

/** Combo bonuses for one side of a clash, as labelled parts the table can show. */
export function comboBonusesFor(duel, side, card, opposingCard) {
  const parts = [];
  if (card.tool || opposingCard.tool) return parts;
  const counter = side === 'player' ? duel.bonuses.counterBonus : 3;
  const chain = side === 'player' ? duel.bonuses.chainBonus : 2;
  const echo = side === 'player' ? duel.bonuses.echoBonus : 2;
  const lastSuit = side === 'player' ? duel.playerLastSuit : duel.rivalLastSuit;
  if (countersSuit(card.suit, opposingCard.suit)) {
    if (side === 'rival' && duel.anchorDown) parts.push({ label: 'COUNTER ANCHORED', points: 0 });
    else parts.push({ label: `COUNTER +${counter}`, points: counter });
  }
  if (lastSuit === card.suit) parts.push({ label: `CHAIN +${chain}`, points: chain });
  if (card.value === opposingCard.value) parts.push({ label: `ECHO +${echo}`, points: echo });
  if (side === 'player' && duel.bellRung) {
    const doubled = parts.reduce((sum, part) => sum + part.points, 0);
    if (doubled > 0) parts.push({ label: `BELL +${doubled}`, points: doubled });
  }
  if (side === 'rival' && duel.rivalToolPlayed?.tool === 'bell') {
    const doubled = parts.reduce((sum, part) => sum + part.points, 0);
    if (doubled > 0) parts.push({ label: `BELL +${doubled}`, points: doubled });
  }
  return parts;
}

const totalOf = (card, parts) => card.value + parts.reduce((sum, part) => sum + part.points, 0);

/** Spend a tool card from your hand for wind. Returns true when it was playable. */
export function playToolCard(duel, handIndex) {
  const card = duel.playerHand[handIndex];
  if (!card?.tool || duel.phase !== PHASE_COMMIT || windCostOf(card) > duel.playerWind) return false;
  duel.playerHand.splice(handIndex, 1);
  duel.playerWind -= windCostOf(card);
  if (card.tool === 'lantern') { duel.lanternLit = true; duel.message = 'The lantern shows the rival card exactly.'; }
  if (card.tool === 'anchor') {
    duel.anchorDown = true;
    duel.playerLife = Math.min(duel.playerMaxLife, duel.playerLife + 2);
    duel.message = 'Anchor down: rival counter cancelled, hull mended +2.';
  }
  if (card.tool === 'gust') { duel.playerHand = []; duel.message = 'A gust takes your hand and deals a fresh one.'; }
  if (card.tool === 'bell') { duel.bellRung = true; duel.message = 'The storm bell doubles your combo bonuses.'; }
  drawUpTo(duel, 'player');
  return true;
}

/**
 * Play a suit card from your hand against the committed rival card.
 * Resolves bonuses and damage, records the result for the reveal, returns it or null.
 */
export function playClashCard(duel, handIndex) {
  const card = duel.playerHand[handIndex];
  if (!card || card.tool || duel.phase !== PHASE_COMMIT || windCostOf(card) > duel.playerWind) return null;
  duel.playerHand.splice(handIndex, 1);
  duel.playerWind -= windCostOf(card);
  duel.playerPlayed = card;
  const rivalCard = duel.rivalCommitted;
  const playerParts = comboBonusesFor(duel, 'player', card, rivalCard);
  const rivalParts = comboBonusesFor(duel, 'rival', rivalCard, card);
  const playerTotal = totalOf(card, playerParts);
  const rivalTotal = totalOf(rivalCard, rivalParts);
  const damage = Math.abs(playerTotal - rivalTotal);
  let winner = 'tie';
  if (playerTotal > rivalTotal) { winner = 'player'; duel.rivalLife -= Math.max(1, damage); }
  if (rivalTotal > playerTotal) { winner = 'rival'; duel.playerLife -= Math.max(1, damage); }
  duel.chainStreak = duel.playerLastSuit === card.suit ? duel.chainStreak + 1 : 1;
  duel.playerSuitCounts[card.suit] = (duel.playerSuitCounts[card.suit] ?? 0) + 1;
  duel.campaign.bestCombo = Math.max(duel.campaign.bestCombo, playerParts.reduce((s, p) => s + p.points, 0));
  if (winner === 'player') duel.campaign.clashesWon += 1;
  if (winner === 'rival') duel.campaign.clashesLost += 1;
  duel.lastResult = { card, rivalCard, playerParts, rivalParts, playerTotal, rivalTotal, winner, damage: Math.max(1, damage) };
  duel.playerLastSuit = card.suit;
  duel.rivalLastSuit = rivalCard.suit;
  duel.phase = duel.playerLife <= 0 || duel.rivalLife <= 0 ? PHASE_OVER : PHASE_REVEAL;
  duel.message = winner === 'tie' ? 'Dead even. The harbour holds its breath.'
    : winner === 'player' ? `Your ${card.name} lands for ${Math.max(1, damage)}.` : `${rivalCard.name} breaks through for ${Math.max(1, damage)}.`;
  return duel.lastResult;
}

/** After the reveal: refill hands and wind, captain commits the next card. */
export function advanceToNextClash(duel) {
  if (duel.phase !== PHASE_REVEAL) return;
  duel.playerWind = Math.min(6, duel.playerWind + duel.bonuses.windRegen);
  duel.rivalWind = Math.min(6, duel.rivalWind + 2);
  drawUpTo(duel, 'player');
  drawUpTo(duel, 'rival');
  commitRivalCard(duel);
}

/** True when the player can afford at least one suit card; otherwise wind refills free. */
export function ensurePlayableHand(duel) {
  const stuck = !duel.playerHand.some((card) => !card.tool && windCostOf(card) <= duel.playerWind);
  if (stuck && duel.phase === PHASE_COMMIT) {
    duel.playerWind = Math.min(6, duel.playerWind + 2);
    duel.message = 'The wind rises: +2 wind so you can answer.';
  }
  return stuck;
}
