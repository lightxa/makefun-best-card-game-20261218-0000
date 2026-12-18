// Screenshot scenes behind ?shot=title|duel|win|loss. Each scene is a real game state
// built through the duel rules (dealt hands, a committed rival card, a resolved clash),
// frozen at the moment that shows the game most completely. Same seed, same frame.

import { DOCKS, newCampaign } from './campaign-docks.js';
import { playClashCard, startDuel } from './duel-rules.js';
import { SCREEN_DUEL, SCREEN_LOSS, SCREEN_TITLE, SCREEN_WIN, newGame } from './input-and-flow.js';

const suitCard = (suit, value, name) => ({ suit, value, name });
const lantern = { tool: 'lantern', name: 'LANTERN', cost: 1, suit: 'tool', value: 0, lines: ['Reveal the rival', 'card exactly'] };
const bell = { tool: 'bell', name: 'STORM BELL', cost: 2, suit: 'tool', value: 0, lines: ['Double your combo', 'bonuses this clash'] };

function duelScene(seed) {
  const game = newGame(seed);
  game.campaign = newCampaign(seed);
  game.campaign.dockIndex = 2; // Sella's Reach: the captain who reads you back
  game.campaign.docksCleared = 2;
  game.campaign.relics = ['hand', 'chain'];
  game.campaign.clashesWon = 9;
  const duel = startDuel(game.campaign, DOCKS[2], game.random);
  // A mid-duel table: Sella commits EMBER 8, you answer TIDE 7 for counter plus chain.
  duel.playerLife = 17;
  duel.rivalLife = 19;
  duel.clashNumber = 6;
  duel.playerWind = 6;
  duel.playerLastSuit = 'tide';
  duel.rivalLastSuit = 'stone';
  duel.chainStreak = 1;
  duel.rivalCommitted = suitCard('ember', 8, 'EMBER Leviathan');
  duel.rivalIntent = { suit: 'ember', band: 'HIGH' };
  duel.rivalHand = [
    suitCard('tide', 4, 'TIDE Breaker'), suitCard('stone', 6, 'STONE Maelstrom'),
    suitCard('gale', 3, 'GALE Squall'), suitCard('ember', 5, 'EMBER Tempest'),
    suitCard('tide', 9, 'TIDE Worldstorm'),
  ];
  duel.playerHand = [
    suitCard('tide', 7, 'TIDE Cyclone'), suitCard('gale', 9, 'GALE Worldstorm'),
    lantern, suitCard('stone', 5, 'STONE Tempest'),
    suitCard('ember', 3, 'EMBER Squall'), bell,
  ];
  game.duel = duel;
  game.screen = SCREEN_DUEL;
  playClashCard(duel, 0); // resolves through the real rules: counter +3, chain +3
  duel.message = 'TIDE douses EMBER: counter and chain land together.';
  return game;
}

function endScene(seed, won) {
  const game = newGame(seed);
  game.campaign = newCampaign(seed);
  game.campaign.dockIndex = won ? 4 : 3;
  game.campaign.docksCleared = won ? 5 : 3;
  game.campaign.clashesWon = won ? 31 : 18;
  game.campaign.bestCombo = 9;
  game.campaign.relics = ['hand', 'chain', 'wheel'];
  const duel = startDuel(game.campaign, DOCKS[game.campaign.dockIndex], game.random);
  duel.playerLife = won ? 14 : 0;
  duel.rivalLife = won ? 0 : 11;
  game.duel = duel;
  game.screen = won ? SCREEN_WIN : SCREEN_LOSS;
  return game;
}

/** Build the frozen game state for a ?shot= name, or null for normal play. */
export function shotScene(name, seed) {
  let game = null;
  if (name === 'title') { game = newGame(seed); game.screen = SCREEN_TITLE; }
  if (name === 'duel') game = duelScene(seed);
  if (name === 'win') game = endScene(seed, true);
  if (name === 'loss') game = endScene(seed, false);
  if (game) { game.frozen = true; game.time = 1.25; }
  return game;
}
