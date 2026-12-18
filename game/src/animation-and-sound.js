// Feel and polish for Galehaven: eased card slides and flips, floating damage numbers,
// suit-coloured particle bursts, a win flourish of rising sails, and WebAudio tones
// generated in code. No audio files, no network: every sound is an oscillator.

const tweens = [];
const particles = [];
const floaters = [];
let audioContext = null;
let muted = false;

export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/** Animate a value from `from` to `to` over seconds, calling onUpdate each frame. */
export function tweenValue(from, to, seconds, onUpdate, onDone) {
  tweens.push({ from, to, seconds, elapsed: 0, onUpdate, onDone });
}

/** Burst of suit-coloured sparks where a clash lands. */
export function burstParticles(x, y, color, count = 26) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 260;
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      life: 0.9, age: 0, color, size: 2 + Math.random() * 4,
    });
  }
}

/** A rising damage or bonus number over the table. */
export function floatText(x, y, text, color) {
  floaters.push({ x, y, text, color, age: 0, life: 1.4 });
}

/** The win flourish: golden sails and sparks rising across the whole table. */
export function winFlourish(width, height) {
  for (let i = 0; i < 90; i += 1) {
    particles.push({
      x: Math.random() * width, y: height + 10,
      vx: (Math.random() - 0.5) * 60, vy: -(140 + Math.random() * 260),
      life: 2.2, age: 0, color: ['#f2c94c', '#2fd4c4', '#ff8a3d', '#3fa9f5'][i % 4],
      size: 3 + Math.random() * 5,
    });
  }
}

/** Advance every tween, particle and floater by dt seconds. */
export function stepAnimations(dt) {
  for (let i = tweens.length - 1; i >= 0; i -= 1) {
    const tween = tweens[i];
    tween.elapsed += dt;
    const t = Math.min(1, tween.elapsed / tween.seconds);
    tween.onUpdate(tween.from + (tween.to - tween.from) * easeOutCubic(t));
    if (t >= 1) { tweens.splice(i, 1); tween.onDone?.(); }
  }
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i -= 1) {
    floaters[i].age += dt;
    floaters[i].y -= 46 * dt;
    if (floaters[i].age >= floaters[i].life) floaters.splice(i, 1);
  }
}

export function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx) {
  ctx.textAlign = 'center';
  ctx.font = '900 44px Georgia, serif';
  for (const floater of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - floater.age / floater.life);
    ctx.fillStyle = floater.color;
    ctx.strokeStyle = 'rgba(4,12,20,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function tone(frequency, seconds, type = 'sine', gain = 0.12, delay = 0) {
  if (muted) return;
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(gain, start);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(envelope).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  } catch { /* sound is decoration; a silent table still plays */ }
}

export const soundCardSlide = () => tone(320, 0.12, 'triangle', 0.06);
export const soundCardFlip = () => { tone(520, 0.09, 'triangle', 0.08); tone(780, 0.12, 'sine', 0.08, 0.07); };
export const soundCounterChime = () => { tone(880, 0.18, 'sine', 0.12); tone(1318, 0.24, 'sine', 0.1, 0.09); };
export const soundHitThud = () => tone(90, 0.28, 'sine', 0.22);
export const soundToolBell = () => { tone(659, 0.3, 'sine', 0.12); tone(988, 0.4, 'sine', 0.1, 0.12); };
export const soundWinArpeggio = () => [523, 659, 784, 1046].forEach((note, i) => tone(note, 0.42, 'triangle', 0.13, i * 0.13));
export const soundLossFall = () => [392, 330, 262, 196].forEach((note, i) => tone(note, 0.45, 'triangle', 0.11, i * 0.16));
export const toggleMuted = () => { muted = !muted; return muted; };
