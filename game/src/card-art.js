// Card faces and backs for Galehaven, drawn in code. A face is readable at thumbnail size:
// a huge power number, a suit shape told by colour and form (spiral, wave, flame, diamond),
// the suit name, wind cost pips, and which suit it counters. Tool cards are dark and gold.

import { suitById, windCostOf } from './suits-and-deck.js';

export const CARD_W = 148;
export const CARD_H = 208;

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** The suit glyph: spiral for Gale, wave for Tide, flame for Ember, diamond for Stone. */
export function drawSuitGlyph(ctx, suitId, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.14);
  ctx.lineCap = 'round';
  if (suitId === 'gale') {
    ctx.beginPath();
    for (let angle = 0; angle < Math.PI * 4.4; angle += 0.25) {
      const radius = (angle / (Math.PI * 4.4)) * size * 0.52;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (angle === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (suitId === 'tide') {
    for (const row of [-0.34, 0, 0.34]) {
      ctx.beginPath();
      for (let step = 0; step <= 20; step += 1) {
        const px = x - size * 0.55 + (step / 20) * size * 1.1;
        const py = y + row * size + Math.sin((step / 20) * Math.PI * 2) * size * 0.13;
        if (step === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (suitId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.62);
    ctx.bezierCurveTo(x + size * 0.5, y - size * 0.1, x + size * 0.42, y + size * 0.3, x, y + size * 0.58);
    ctx.bezierCurveTo(x - size * 0.42, y + size * 0.3, x - size * 0.5, y - size * 0.1, x, y - size * 0.62);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.28, size * 0.16, size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.62);
    ctx.lineTo(x + size * 0.46, y);
    ctx.lineTo(x, y + size * 0.62);
    ctx.lineTo(x - size * 0.46, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,0,0.55)';
    ctx.lineWidth = Math.max(2, size * 0.07);
    ctx.beginPath();
    ctx.moveTo(x - size * 0.46, y);
    ctx.lineTo(x + size * 0.46, y);
    ctx.moveTo(x, y - size * 0.62);
    ctx.lineTo(x, y + size * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

/** Tool glyphs drawn in gold: lantern, anchor, gust spiral and storm bell. */
export function drawToolGlyph(ctx, tool, x, y, size) {
  ctx.save();
  ctx.strokeStyle = '#f2c94c';
  ctx.fillStyle = '#f2c94c';
  ctx.lineWidth = Math.max(3, size * 0.1);
  ctx.lineCap = 'round';
  if (tool === 'lantern') {
    ctx.strokeRect(x - size * 0.34, y - size * 0.42, size * 0.68, size * 0.84);
    ctx.beginPath(); ctx.arc(x, y, size * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - size * 0.42); ctx.lineTo(x, y - size * 0.62); ctx.stroke();
  } else if (tool === 'anchor') {
    ctx.beginPath(); ctx.arc(x, y - size * 0.44, size * 0.14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.3); ctx.lineTo(x, y + size * 0.46);
    ctx.moveTo(x - size * 0.34, y - size * 0.08); ctx.lineTo(x + size * 0.34, y - size * 0.08);
    ctx.moveTo(x - size * 0.44, y + size * 0.18);
    ctx.quadraticCurveTo(x - size * 0.4, y + size * 0.52, x, y + size * 0.52);
    ctx.quadraticCurveTo(x + size * 0.4, y + size * 0.52, x + size * 0.44, y + size * 0.18);
    ctx.stroke();
  } else if (tool === 'gust') {
    drawSuitGlyph(ctx, 'gale', x, y, size, '#f2c94c');
  } else {
    ctx.beginPath();
    ctx.moveTo(x - size * 0.4, y + size * 0.34);
    ctx.quadraticCurveTo(x - size * 0.36, y - size * 0.34, x, y - size * 0.44);
    ctx.quadraticCurveTo(x + size * 0.36, y - size * 0.34, x + size * 0.4, y + size * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + size * 0.48, size * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Wind cost badge in the header corner: a gold coin with the price in big type. */
function drawWindBadge(ctx, card, x, y, scale) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 17 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c94c';
  ctx.fill();
  ctx.lineWidth = 3 * scale;
  ctx.strokeStyle = '#7d5c10';
  ctx.stroke();
  ctx.fillStyle = '#241a08';
  ctx.font = `900 ${24 * scale}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(windCostOf(card)), x, y + 9 * scale);
  ctx.fillStyle = '#ffeec2';
  ctx.font = `900 ${11 * scale}px Georgia, serif`;
  ctx.fillText('WIND', x, y + 30 * scale);
  ctx.restore();
}

/** A face-up card at (x, y) top-left, scaled; `lift` raises it with a shadow when hovered. */
export function drawCardFace(ctx, card, x, y, scale = 1, lift = 0) {
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14 + lift * 2;
  ctx.shadowOffsetY = 6 + lift;
  if (card.tool) {
    roundedRect(ctx, x, y - lift, w, h, 16 * scale);
    ctx.fillStyle = '#241a08';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 5 * scale;
    ctx.strokeStyle = '#f2c94c';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2c94c';
    drawToolGlyph(ctx, card.tool, x + w / 2, y - lift + 58 * scale, 56 * scale);
    ctx.font = `900 ${21 * scale}px Georgia, serif`;
    ctx.fillText(card.name, x + w / 2, y - lift + 112 * scale);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = `600 ${16 * scale}px Georgia, serif`;
    card.lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y - lift + (140 + i * 22) * scale));
    ctx.fillStyle = '#f2c94c';
    ctx.font = `900 ${19 * scale}px Georgia, serif`;
    ctx.fillText(`COST ${card.cost} WIND`, x + w / 2, y - lift + h - 16 * scale);
    ctx.restore();
    return;
  }
  const suit = suitById(card.suit);
  roundedRect(ctx, x, y - lift, w, h, 16 * scale);
  ctx.fillStyle = '#fdf6e3';
  ctx.fill();
  ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetY = 0;
  ctx.lineWidth = 7 * scale;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  roundedRect(ctx, x + 6 * scale, y - lift + 6 * scale, w - 12 * scale, 52 * scale, 10 * scale);
  ctx.fillStyle = suit.deep;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${23 * scale}px Georgia, serif`;
  ctx.fillText(suit.name, x + 14 * scale, y - lift + 42 * scale);
  drawSuitGlyph(ctx, card.suit, x + w / 2, y - lift + 96 * scale, 48 * scale, suit.color);
  ctx.textAlign = 'center';
  ctx.fillStyle = suit.deep;
  ctx.font = `900 ${66 * scale}px Georgia, serif`;
  ctx.fillText(String(card.value), x + w / 2, y - lift + 178 * scale);
  ctx.font = `700 ${14 * scale}px Georgia, serif`;
  ctx.fillStyle = '#5a4632';
  const beaten = suitById(suit.beats);
  ctx.fillText(`${suit.verb} ${beaten.name} +3`, x + w / 2, y - lift + h - 12 * scale);
  drawWindBadge(ctx, card, x + w - 26 * scale, y - lift + 24 * scale, scale);
  ctx.restore();
}

/** A face-down card: deep harbour blue with a gold compass rose. */
export function drawCardBack(ctx, x, y, scale = 1, lift = 0) {
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12 + lift * 2;
  ctx.shadowOffsetY = 5 + lift;
  roundedRect(ctx, x, y - lift, w, h, 16 * scale);
  ctx.fillStyle = '#123a5c';
  ctx.fill();
  ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetY = 0;
  ctx.lineWidth = 5 * scale;
  ctx.strokeStyle = '#f2c94c';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,201,76,0.75)';
  ctx.lineWidth = 3 * scale;
  roundedRect(ctx, x + 12 * scale, y - lift + 12 * scale, w - 24 * scale, h - 24 * scale, 10 * scale);
  ctx.stroke();
  drawSuitGlyph(ctx, 'gale', x + w / 2, y - lift + h / 2, 74 * scale, '#f2c94c');
  ctx.restore();
}
