// The Galehaven table: title screen, duel table, relic draft, win and loss screens.
// Everything is drawn for a 1280x800 harbour table and scaled to the window. Cards, life
// totals and the rival intent stay huge so the whole game reads at thumbnail size.

import { CARD_H, CARD_W, drawCardBack, drawCardFace, drawSuitGlyph } from './card-art.js';
import { SUITS, suitById, windCostOf } from './suits-and-deck.js';
import { PHASE_OVER, PHASE_REVEAL } from './duel-rules.js';
import { drawFloaters, drawParticles } from './animation-and-sound.js';

export const TABLE_W = 1280;
export const TABLE_H = 800;

function harbourBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, TABLE_H);
  sky.addColorStop(0, '#0b2239');
  sky.addColorStop(0.55, '#10334d');
  sky.addColorStop(1, '#0a2e3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.fillStyle = '#f6e7bd';
  ctx.beginPath();
  ctx.arc(1196, 688, 34, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173) % TABLE_W;
    const y = (i * 97) % 300;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 2 + i);
    ctx.fillStyle = '#ffeec2';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(63,169,245,0.35)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= TABLE_W; x += 16) {
      const y = 716 + row * 24 + Math.sin(x / 90 + time * 1.6 + row) * 6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const felt = ctx.createRadialGradient(640, 420, 120, 640, 420, 720);
  felt.addColorStop(0, 'rgba(20,99,92,0.55)');
  felt.addColorStop(1, 'rgba(20,99,92,0)');
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,20,32,0.82)';
  ctx.strokeStyle = 'rgba(242,201,76,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function lifeBar(ctx, x, y, w, life, maxLife, color, label) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffeec2';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 30, 9);
  ctx.fill();
  const fraction = Math.max(0, life / maxLife);
  ctx.fillStyle = fraction > 0.35 ? color : '#e5484d';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, Math.max(0, (w - 6) * fraction), 24, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 23px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.max(0, life)} / ${maxLife} LIFE`, x + w / 2, y + 23);
}

function windPips(ctx, x, y, wind, label) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffeec2';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(label, x, y + 7);
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 100 + i * 30, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < wind ? '#2fd4c4' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
  }
}

/** Rectangles of the player's hand cards, shared by rendering and input. */
export function handCardRects(duel) {
  const scale = 0.92;
  const w = CARD_W * scale;
  const spacing = 144;
  const total = spacing * (duel.playerHand.length - 1) + w;
  const startX = 770 - total / 2;
  return duel.playerHand.map((card, index) => ({
    card, index, x: startX + index * spacing, y: 592, w, h: CARD_H * scale, scale,
  }));
}

export function startButtonRect() { return { x: 490, y: 648, w: 300, h: 68 }; }
export function againButtonRect() { return { x: 490, y: 620, w: 300, h: 68 }; }
export function relicCardRects(choices) {
  return choices.map((relic, index) => ({ relic, index, x: 215 + index * 300, y: 300, w: 260, h: 300 }));
}

function bigButton(ctx, rect, text, hovered) {
  ctx.fillStyle = hovered ? '#f2c94c' : '#d9a92e';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#7d5c10';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#241a08';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, rect.x + rect.w / 2, rect.y + rect.h / 2 + 11);
}

/** Title screen: the name, the counted systems, a fan of the four suits, how to play. */
export function drawTitleScreen(ctx, game) {
  harbourBackdrop(ctx, game.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c94c';
  ctx.font = '900 104px Georgia, serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 8;
  ctx.strokeText('GALEHAVEN', 640, 138);
  ctx.fillText('GALEHAVEN', 640, 138);
  ctx.fillStyle = '#ffeec2';
  ctx.font = '700 31px Georgia, serif';
  ctx.fillText('A STORM CARD DUEL · 4 SUITS · 40 CARDS · 5 DOCKS · 3 RIVAL CAPTAINS', 640, 188);
  const fan = [
    { suit: 'gale', value: 9, name: 'GALE Worldstorm' },
    { suit: 'tide', value: 7, name: 'TIDE Cyclone' },
    { suit: 'ember', value: 8, name: 'EMBER Leviathan' },
    { suit: 'stone', value: 6, name: 'STONE Maelstrom' },
  ];
  fan.forEach((card, index) => {
    ctx.save();
    ctx.translate(400 + index * 165, 420);
    ctx.rotate((index - 1.5) * 0.09);
    drawCardFace(ctx, card, -CARD_W / 2, -CARD_H / 2, 1, 0);
    ctx.restore();
  });
  panel(ctx, 300, 540, 680, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 23px Georgia, serif';
  ctx.fillText('Read the rival intent, counter the suit, chain your colours,', 640, 576);
  ctx.fillText('spend wind on tools, and take all five docks.', 640, 608);
  bigButton(ctx, startButtonRect(), '▶  SET SAIL', game.hoverButton);
  ctx.fillStyle = 'rgba(255,238,194,0.85)';
  ctx.font = '600 19px Georgia, serif';
  ctx.fillText('Click a card or press 1–6 · M mutes · the captains read you back', 640, 756);
}

function counterWheel(ctx, x, y, counterBonus = 3) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeec2';
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText(`COUNTER WHEEL +${counterBonus}`, x, y - 86);
  const positions = [[0, -52], [58, 0], [0, 52], [-58, 0]];
  SUITS.forEach((suit, index) => {
    const [dx, dy] = positions[index];
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 34, 0, Math.PI * 2);
    ctx.fillStyle = suit.deep;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = suit.color;
    ctx.stroke();
    drawSuitGlyph(ctx, suit.id, x + dx, y + dy - 7, 30, suit.color);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px Georgia, serif';
    ctx.fillText(suit.name, x + dx, y + dy + 26);
  });
  ctx.strokeStyle = 'rgba(242,201,76,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const a = -Math.PI / 2 + i * Math.PI / 2 + 0.42;
    const b = a + Math.PI / 2 - 0.84;
    ctx.beginPath();
    ctx.arc(x, y, 58, a, b);
    ctx.stroke();
    const tipX = x + Math.cos(b) * 58;
    const tipY = y + Math.sin(b) * 58;
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function comboTags(ctx, parts, total, x, y, color) {
  ctx.textAlign = 'center';
  parts.forEach((part, index) => {
    const w = 168;
    ctx.fillStyle = part.points > 0 ? color : 'rgba(120,120,120,0.85)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y + index * 30, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#101c28';
    ctx.font = '900 18px Georgia, serif';
    ctx.fillText(part.label, x, y + index * 30 + 19);
  });
  void total;
}

/** The duel table: rival hand and intent, the clash in the middle, your hand below. */
export function drawDuelTable(ctx, game) {
  const { duel, campaign } = game;
  harbourBackdrop(ctx, game.time);
  panel(ctx, 22, 16, 392, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = duel.captain.color;
  ctx.font = '900 29px Georgia, serif';
  ctx.fillText(duel.captain.name, 42, 52);
  ctx.fillStyle = 'rgba(255,238,194,0.9)';
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillText(duel.captain.title, 42, 78);
  lifeBar(ctx, 42, 92, 340, duel.rivalLife, duel.rivalMaxLife, '#e5484d', '');
  ctx.fillStyle = '#ffeec2';
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(duel.dock.name, 452, 44);
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(462 + i * 34, 74, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < campaign.docksCleared ? '#f2c94c' : i === campaign.dockIndex ? '#2fd4c4' : 'rgba(255,255,255,0.18)';
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,238,194,0.9)';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`CLASH ${duel.clashNumber}`, 452, 116);
  duel.rivalHand.forEach((card, index) => {
    drawCardBack(ctx, 720 + index * 104, 18, 0.56, 0);
  });
  ctx.fillStyle = '#ffeec2';
  ctx.font = '900 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('RIVAL HAND', 720 + duel.rivalHand.length * 52, 152);

  panel(ctx, 22, 150, 300, 300);
  counterWheel(ctx, 172, 272, duel.bonuses.counterBonus);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`CHAIN STREAK ×${duel.chainStreak}`, 172, 402);
  ctx.fillStyle = 'rgba(255,238,194,0.9)';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText(`same suit again: +${duel.bonuses.chainBonus}`, 172, 428);

  const intentSuit = suitById(duel.rivalIntent.suit);
  panel(ctx, 452, 158, 560, 58);
  drawSuitGlyph(ctx, intentSuit.id, 500, 187, 40, intentSuit.color);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px Georgia, serif';
  const intentText = duel.lanternLit
    ? `LANTERN: ${duel.rivalCommitted.name} (${duel.rivalCommitted.value})`
    : `RIVAL INTENT: ${intentSuit.name} · ${duel.rivalIntent.band}`;
  ctx.fillText(intentText, 540, 197);
  if (duel.rivalToolPlayed) {
    ctx.fillStyle = '#f2c94c';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillText(`VOSS SPENDS ${duel.rivalToolPlayed.name}`, 790, 197);
  }

  const clashY = 226;
  const reveal = duel.phase === PHASE_REVEAL || duel.phase === PHASE_OVER;
  if (reveal && duel.lastResult) {
    drawCardFace(ctx, duel.lastResult.rivalCard, 492, clashY, 1.02, 0);
    drawCardFace(ctx, duel.lastResult.card, 812, clashY, 1.02, 0);
    comboTags(ctx, duel.lastResult.rivalParts, duel.lastResult.rivalTotal, 567, clashY + 220, '#ff8a3d');
    comboTags(ctx, duel.lastResult.playerParts, duel.lastResult.playerTotal, 887, clashY + 220, '#2fd4c4');
  } else {
    if (duel.lanternLit) drawCardFace(ctx, duel.rivalCommitted, 492, clashY, 1.02, 0);
    else drawCardBack(ctx, 492, clashY, 1.02, Math.sin(game.time * 2.4) * 3);
    ctx.strokeStyle = 'rgba(255,238,194,0.55)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(812, clashY, CARD_W * 1.02, CARD_H * 1.02, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,238,194,0.9)';
    ctx.font = '900 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOUR CARD', 887, clashY + 104);
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText('click one below', 887, clashY + 134);
  }
  ctx.fillStyle = '#f2c94c';
  ctx.font = '900 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 7;
  ctx.strokeText('VS', 727, clashY + 122);
  ctx.fillText('VS', 727, clashY + 122);
  if (reveal && duel.lastResult) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 46px Georgia, serif';
    const score = `${duel.lastResult.rivalTotal} — ${duel.lastResult.playerTotal}`;
    ctx.strokeText(score, 727, clashY + 190);
    ctx.fillText(score, 727, clashY + 190);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillText(duel.message, 727, 582);

  panel(ctx, 22, 466, 300, 132);
  lifeBar(ctx, 42, 512, 260, duel.playerLife, duel.playerMaxLife, '#2fd4c4', 'YOU');
  windPips(ctx, 42, 572, duel.playerWind, 'WIND');
  if (campaign.relics.length > 0) {
    ctx.fillStyle = '#f2c94c';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`RELICS HELD: ${campaign.relics.length}`, 22, 668);
  }
  ctx.fillStyle = 'rgba(255,238,194,0.85)';
  ctx.font = '600 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keys 1–6 play · M mute', 22, 640);

  for (const rect of handCardRects(duel)) {
    const affordable = windCostOf(rect.card) <= duel.playerWind;
    const lift = game.hoverIndex === rect.index || game.focusIndex === rect.index ? 26 : 0;
    ctx.save();
    if (!affordable) ctx.globalAlpha = 0.62;
    drawCardFace(ctx, rect.card, rect.x, rect.y, rect.scale, lift);
    ctx.restore();
    ctx.fillStyle = 'rgba(6,20,32,0.85)';
    ctx.beginPath();
    ctx.arc(rect.x + 14, rect.y - lift - 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffeec2';
    ctx.font = '900 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(rect.index + 1), rect.x + 14, rect.y - lift + 5);
    if (!affordable) {
      ctx.fillStyle = '#e5484d';
      ctx.font = '900 20px Georgia, serif';
      ctx.fillText('NO WIND', rect.x + rect.w / 2, rect.y + rect.h / 2);
    }
  }
  drawParticles(ctx);
  drawFloaters(ctx);
}

/** Relic draft between docks: pick one of three, build a different hand each run. */
export function drawRelicDraft(ctx, game) {
  harbourBackdrop(ctx, game.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c94c';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('DOCK CLEARED!', 640, 150);
  ctx.fillStyle = '#ffeec2';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText(`${game.campaign.docksCleared} of 5 docks taken · choose one relic`, 640, 200);
  for (const rect of relicCardRects(game.relicChoices)) {
    const lift = game.hoverRelic === rect.index ? 18 : 0;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#241a08';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y - lift, rect.w, rect.h, 20);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#f2c94c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y - lift, rect.w, rect.h, 20);
    ctx.stroke();
    drawSuitGlyph(ctx, SUITS[rect.index % 4].id, rect.x + rect.w / 2, rect.y - lift + 86, 76, '#f2c94c');
    ctx.fillStyle = '#f2c94c';
    ctx.font = '900 30px Georgia, serif';
    ctx.fillText(rect.relic.name, rect.x + rect.w / 2, rect.y - lift + 176);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '600 24px Georgia, serif';
    rect.relic.lines.forEach((line, i) => ctx.fillText(line, rect.x + rect.w / 2, rect.y - lift + 222 + i * 32));
    ctx.fillStyle = 'rgba(255,238,194,0.8)';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(`press ${rect.index + 1}`, rect.x + rect.w / 2, rect.y - lift + rect.h - 20);
  }
  drawParticles(ctx);
}

/** Win and loss screens with the campaign record and a way back to the table. */
export function drawEndScreen(ctx, game, won) {
  harbourBackdrop(ctx, game.time);
  const { campaign, duel } = game;
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#f2c94c' : '#e5484d';
  ctx.font = '900 82px Georgia, serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 8;
  const headline = won ? 'CHAMPION OF GALEHAVEN' : 'THE HARBOUR TAKES YOU';
  ctx.strokeText(headline, 640, 170);
  ctx.fillText(headline, 640, 170);
  ctx.fillStyle = '#ffeec2';
  ctx.font = '700 29px Georgia, serif';
  ctx.fillText(won
    ? 'All five docks fly your colours. The captains salute the storm.'
    : `${duel.captain.name} keeps ${duel.dock.name.split('·')[1]?.trim() ?? 'the dock'}.`, 640, 222);
  const fan = [
    { suit: 'gale', value: 9, name: 'GALE Worldstorm' },
    { suit: 'ember', value: 8, name: 'EMBER Leviathan' },
    { suit: 'tide', value: 7, name: 'TIDE Cyclone' },
  ];
  fan.forEach((card, index) => {
    ctx.save();
    ctx.translate(480 + index * 165, 400);
    ctx.rotate((index - 1) * (won ? 0.1 : 0.22));
    if (won) drawCardFace(ctx, card, -CARD_W / 2, -CARD_H / 2, 0.92, 0);
    else drawCardBack(ctx, -CARD_W / 2, -CARD_H / 2, 0.92, 0);
    ctx.restore();
  });
  panel(ctx, 390, 512, 500, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(`Docks cleared ${campaign.docksCleared}/5 · Clashes won ${campaign.clashesWon}`, 640, 550);
  ctx.fillText(`Best combo +${campaign.bestCombo} · Life left ${Math.max(0, duel.playerLife)}`, 640, 586);
  bigButton(ctx, againButtonRect(), won ? '▶  SAIL AGAIN' : '▶  REMATCH', game.hoverButton);
  drawParticles(ctx);
  drawFloaters(ctx);
}
