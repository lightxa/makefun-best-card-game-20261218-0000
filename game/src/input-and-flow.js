// Input and screen flow for Galehaven: title to duel, clash to clash, dock to relic
// draft, and the win and loss screens. Mouse clicks and number keys play the same cards;
// a reveal lingers long enough to read the combo tags, then the next clash is dealt.

import { seededRandom } from './suits-and-deck.js';
import { DOCKS, draftRelicChoices, newCampaign } from './campaign-docks.js';
import { PHASE_OVER, PHASE_REVEAL, advanceToNextClash, ensurePlayableHand, playClashCard, playToolCard, startDuel } from './duel-rules.js';
import { againButtonRect, handCardRects, relicCardRects, startButtonRect } from './table-render.js';
import {
  burstParticles, floatText, soundCardFlip, soundCardSlide, soundCounterChime,
  soundHitThud, soundLossFall, soundToolBell, soundWinArpeggio, toggleMuted, winFlourish,
} from './animation-and-sound.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_DUEL = 'duel';
export const SCREEN_RELIC = 'relic';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';

/** A fresh game on the title screen; the seed makes every shuffle reproducible. */
export function newGame(seed = 20261218) {
  return {
    screen: SCREEN_TITLE,
    seed,
    random: seededRandom(seed),
    campaign: newCampaign(seed),
    duel: null,
    relicChoices: [],
    hoverIndex: -1,
    focusIndex: -1,
    hoverRelic: -1,
    hoverButton: false,
    time: 0,
    revealTimer: 0,
    frozen: false,
  };
}

/** Deal the current dock's duel and put the table on screen. */
export function startCurrentDock(game) {
  const dock = DOCKS[game.campaign.dockIndex];
  game.duel = startDuel(game.campaign, dock, game.random);
  ensurePlayableHand(game.duel);
  game.screen = SCREEN_DUEL;
  game.focusIndex = 0;
  soundCardSlide();
}

function afterClashResolved(game) {
  const { duel } = game;
  const result = duel.lastResult;
  soundCardFlip();
  if (result.playerParts.some((part) => part.label.startsWith('COUNTER') && part.points > 0)) soundCounterChime();
  if (result.winner !== 'tie') {
    soundHitThud();
    const x = result.winner === 'player' ? 567 : 887;
    burstParticles(x, 330, result.winner === 'player' ? '#2fd4c4' : '#ff8a3d', 34);
    floatText(x, 250, `-${result.damage} LIFE`, result.winner === 'player' ? '#2fd4c4' : '#ff8a3d');
  }
  game.revealTimer = 0;
}

/** Play the hand card at index: tools spend wind, suit cards resolve the clash. */
export function playHandCard(game, index) {
  const { duel } = game;
  if (game.screen !== SCREEN_DUEL || !duel) return;
  const card = duel.playerHand[index];
  if (!card) return;
  if (card.tool) {
    if (playToolCard(duel, index)) { soundToolBell(); ensurePlayableHand(duel); }
    return;
  }
  if (playClashCard(duel, index)) afterClashResolved(game);
}

function settleFinishedDuel(game) {
  const { duel, campaign } = game;
  if (duel.rivalLife <= 0) {
    campaign.docksCleared += 1;
    if (campaign.dockIndex >= DOCKS.length - 1) {
      game.screen = SCREEN_WIN;
      soundWinArpeggio();
      winFlourish(1280, 800);
    } else {
      game.relicChoices = draftRelicChoices(campaign, game.random);
      game.screen = SCREEN_RELIC;
      soundWinArpeggio();
      burstParticles(640, 300, '#f2c94c', 60);
    }
  } else {
    game.screen = SCREEN_LOSS;
    soundLossFall();
  }
}

/** Per-frame flow: advance a finished reveal, settle a finished duel. */
export function updateFlow(game, dt) {
  if (game.frozen || game.screen !== SCREEN_DUEL || !game.duel) return;
  if (game.duel.phase === PHASE_REVEAL) {
    game.revealTimer += dt;
    if (game.revealTimer > 1.9) {
      advanceToNextClash(game.duel);
      ensurePlayableHand(game.duel);
      soundCardSlide();
    }
  } else if (game.duel.phase === PHASE_OVER) {
    game.revealTimer += dt;
    if (game.revealTimer > 1.9) settleFinishedDuel(game);
  }
}

const inside = (rect, x, y) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;

/** Mouse move in table coordinates: hover lift for cards, relics and buttons. */
export function handleHover(game, x, y) {
  game.hoverButton = inside(startButtonRect(), x, y) || inside(againButtonRect(), x, y);
  game.hoverIndex = -1;
  game.hoverRelic = -1;
  if (game.screen === SCREEN_DUEL && game.duel) {
    for (const rect of handCardRects(game.duel)) {
      if (inside({ ...rect, y: rect.y - 26 }, x, y)) game.hoverIndex = rect.index;
    }
  }
  if (game.screen === SCREEN_RELIC) {
    for (const rect of relicCardRects(game.relicChoices)) {
      if (inside(rect, x, y)) game.hoverRelic = rect.index;
    }
  }
}

/** Mouse click in table coordinates, routed by the current screen. */
export function handleClick(game, x, y) {
  if (game.screen === SCREEN_TITLE && inside(startButtonRect(), x, y)) {
    game.campaign = newCampaign(game.seed);
    game.random = seededRandom(game.seed);
    startCurrentDock(game);
  } else if (game.screen === SCREEN_DUEL && game.duel) {
    if (game.duel.phase === PHASE_REVEAL) { game.revealTimer = 99; return; }
    for (const rect of handCardRects(game.duel)) {
      if (inside({ ...rect, y: rect.y - 26 }, x, y)) { playHandCard(game, rect.index); return; }
    }
  } else if (game.screen === SCREEN_RELIC) {
    for (const rect of relicCardRects(game.relicChoices)) {
      if (inside(rect, x, y)) chooseRelic(game, rect.index);
    }
  } else if ((game.screen === SCREEN_WIN || game.screen === SCREEN_LOSS) && inside(againButtonRect(), x, y)) {
    game.campaign = newCampaign(game.seed + 1);
    game.random = seededRandom(game.seed + 1);
    startCurrentDock(game);
  }
}

/** Take a drafted relic and sail to the next dock. */
export function chooseRelic(game, index) {
  const relic = game.relicChoices[index];
  if (!relic) return;
  game.campaign.relics.push(relic.id);
  game.campaign.dockIndex += 1;
  soundToolBell();
  startCurrentDock(game);
}

/** Keyboard: number keys play cards and pick relics, arrows move focus, M mutes. */
export function handleKey(game, key) {
  if (key === 'm' || key === 'M') { toggleMuted(); return; }
  if (game.screen === SCREEN_TITLE && (key === 'Enter' || key === ' ')) {
    game.campaign = newCampaign(game.seed);
    game.random = seededRandom(game.seed);
    startCurrentDock(game);
    return;
  }
  if ((game.screen === SCREEN_WIN || game.screen === SCREEN_LOSS) && (key === 'Enter' || key === 'r' || key === 'R')) {
    game.campaign = newCampaign(game.seed + 1);
    game.random = seededRandom(game.seed + 1);
    startCurrentDock(game);
    return;
  }
  const number = Number.parseInt(key, 10);
  if (game.screen === SCREEN_DUEL && game.duel) {
    if (key === 'ArrowRight') game.focusIndex = Math.min(game.duel.playerHand.length - 1, game.focusIndex + 1);
    else if (key === 'ArrowLeft') game.focusIndex = Math.max(0, game.focusIndex - 1);
    else if (key === 'Enter' && game.focusIndex >= 0) playHandCard(game, game.focusIndex);
    else if (number >= 1 && number <= 6) playHandCard(game, number - 1);
  }
  if (game.screen === SCREEN_RELIC && number >= 1 && number <= 3) chooseRelic(game, number - 1);
}
