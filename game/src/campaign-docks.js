// The five docks of the Galehaven campaign and the relics drafted between them.
// Docks 1-2 face Bram, 3-4 face Sella who reads you, dock 5 faces Admiral Voss.
// Clearing a dock offers one of three relics, so no two runs build the same deck hand.

import { CAPTAINS } from './rival-captains.js';

export const DOCKS = [
  { name: 'DOCK 1 · LANTERN PIER', captain: CAPTAINS[0], rivalLife: 18 },
  { name: 'DOCK 2 · EMBER WHARF', captain: CAPTAINS[0], rivalLife: 21 },
  { name: 'DOCK 3 · SELLA’S REACH', captain: CAPTAINS[1], rivalLife: 23 },
  { name: 'DOCK 4 · THE COUNTER TIDE', captain: CAPTAINS[1], rivalLife: 26 },
  { name: 'DOCK 5 · VOSS’S STORM LEDGER', captain: CAPTAINS[2], rivalLife: 30 },
];

export const RELICS = [
  { id: 'hull', name: 'OAKEN HULL', lines: ['+6 max life,', 'heal 6 now'] },
  { id: 'wheel', name: 'BRASS WHEEL', lines: ['Counter bonus', '+3 becomes +4'] },
  { id: 'chain', name: 'CHAIN OF GALES', lines: ['Chain bonus', '+2 becomes +3'] },
  { id: 'sails', name: 'WIDE SAILS', lines: ['+1 wind', 'every clash'] },
  { id: 'hand', name: 'DEEP POCKETS', lines: ['Hold 6 cards', 'instead of 5'] },
  { id: 'echo', name: 'ECHO SHELL', lines: ['Echo bonus', '+2 becomes +4'] },
];

/** Fresh campaign state: dock index, relics held, and running totals for the end screens. */
export function newCampaign(seed) {
  return {
    seed,
    dockIndex: 0,
    relics: [],
    clashesWon: 0,
    clashesLost: 0,
    bestCombo: 0,
    docksCleared: 0,
  };
}

/** Three distinct relics offered after a cleared dock, drawn from the seeded random. */
export function draftRelicChoices(campaign, random) {
  const pool = RELICS.filter((relic) => !campaign.relics.includes(relic.id));
  const choices = [];
  while (choices.length < 3 && pool.length > 0) {
    choices.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return choices;
}

/** The numeric bonuses the held relics grant, read by the duel rules each clash. */
export function relicBonuses(campaign) {
  const held = (id) => campaign.relics.includes(id);
  return {
    maxLife: 24 + (held('hull') ? 6 : 0),
    counterBonus: 3 + (held('wheel') ? 1 : 0),
    chainBonus: 2 + (held('chain') ? 1 : 0),
    echoBonus: 2 + (held('echo') ? 2 : 0),
    windRegen: 2 + (held('sails') ? 1 : 0),
    handSize: 5 + (held('hand') ? 1 : 0),
  };
}
