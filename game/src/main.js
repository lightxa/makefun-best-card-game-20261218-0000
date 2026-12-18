// Galehaven boot: canvas, letterboxed 1280x800 table, frame loop, mouse and keyboard.
// ?seed=<n> deals a reproducible campaign; ?shot=title|duel|win|loss freezes a real
// game state for screenshots. No network, no assets: everything is drawn in code.

import { TABLE_H, TABLE_W, drawDuelTable, drawEndScreen, drawRelicDraft, drawTitleScreen } from './table-render.js';
import { SCREEN_DUEL, SCREEN_LOSS, SCREEN_RELIC, SCREEN_TITLE, SCREEN_WIN, handleClick, handleHover, handleKey, newGame, updateFlow } from './input-and-flow.js';
import { stepAnimations } from './animation-and-sound.js';
import { shotScene } from './shot-scenes.js';

const canvas = document.getElementById('table');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '20261218', 10) || 20261218;
const game = shotScene(params.get('shot'), seed) ?? newGame(seed);

let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;

function resizeCanvasToWindow() {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / TABLE_W, canvas.height / TABLE_H);
  viewOffsetX = (canvas.width - TABLE_W * viewScale) / 2;
  viewOffsetY = (canvas.height - TABLE_H * viewScale) / 2;
}

function toTableCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewOffsetX) / viewScale, y: (py - viewOffsetY) / viewScale };
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toTableCoords(event);
  handleHover(game, x, y);
});
canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toTableCoords(event);
  handleClick(game, x, y);
});
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
  handleKey(game, event.key);
});
window.addEventListener('resize', resizeCanvasToWindow);
resizeCanvasToWindow();

let lastTimestamp = performance.now();
let lastStatus = '';

function drawFrame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (!game.frozen) {
    game.time += dt;
    stepAnimations(dt);
    updateFlow(game, dt);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOffsetX, viewOffsetY);
  if (game.screen === SCREEN_TITLE) drawTitleScreen(ctx, game);
  else if (game.screen === SCREEN_DUEL) drawDuelTable(ctx, game);
  else if (game.screen === SCREEN_RELIC) drawRelicDraft(ctx, game);
  else if (game.screen === SCREEN_WIN) drawEndScreen(ctx, game, true);
  else if (game.screen === SCREEN_LOSS) drawEndScreen(ctx, game, false);
  const spoken = game.duel
    ? `${game.duel.dock.name}. You ${Math.max(0, game.duel.playerLife)} life, rival ${Math.max(0, game.duel.rivalLife)}. ${game.duel.message}`
    : 'Galehaven title screen. Press Enter to set sail.';
  if (spoken !== lastStatus) { status.textContent = spoken; lastStatus = spoken; }
  requestAnimationFrame(drawFrame);
}
requestAnimationFrame(drawFrame);
