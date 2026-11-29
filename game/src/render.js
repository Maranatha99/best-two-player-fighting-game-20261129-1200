// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 stage is scaled to fit the window and centred. Fighters are drawn
// as flat canvas shapes — Garuda in gold and crimson with a winged headband,
// Komodo in green with a spiked back — posed by their state, so a punch, a
// kick, a block and a knock-out each read at a glance.

import { FIELD, FONT, PALETTE, ROUND_TIME } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Round pips: how many rounds each fighter has banked, drawn under the bars. */
const BAR = { y: 26, height: 26, width: 480 };

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight ?? ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun over the arena.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 430, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 430, 96, 0, Math.PI * 2);
    ctx.fill();
    // Distant temple roofs, left and right, in silhouette.
    ctx.fillStyle = PALETTE.temple;
    for (const baseX of [60, 1050]) {
      ctx.beginPath();
      ctx.moveTo(baseX, 520);
      ctx.lineTo(baseX + 70, 420);
      ctx.lineTo(baseX + 140, 520);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(baseX + 24, 520, 92, 40);
    }
    ctx.fillStyle = PALETTE.templeDark;
    ctx.fillRect(0, 540, FIELD.width, 80);
    // Bamboo fence posts along the back of the stage.
    ctx.fillStyle = '#6b4a2a';
    for (let x = 20; x < FIELD.width; x += 64) ctx.fillRect(x, 556, 10, 64);
    ctx.fillRect(0, 556, FIELD.width, 8);
  }

  function drawFloor() {
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorLine;
    for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    // The woven fighting mat in the middle of the stage.
    ctx.fillStyle = PALETTE.mat;
    ctx.fillRect(300, FIELD.groundY + 14, 680, 72);
    ctx.strokeStyle = PALETTE.matEdge;
    ctx.lineWidth = 4;
    ctx.strokeRect(300, FIELD.groundY + 14, 680, 72);
    ctx.strokeStyle = 'rgba(201, 138, 61, 0.5)';
    ctx.lineWidth = 2;
    for (let x = 330; x < 980; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 14);
      ctx.lineTo(x, FIELD.groundY + 86);
      ctx.stroke();
    }
  }

  /** One fighter, posed by state: idle sway, walk stride, jump tuck, a punch or
   *  kick extended toward the foe, arms crossed for a block, recoil on a hit,
   *  flat on the mat when knocked out. */
  function drawFighter(f, time) {
    const cx = f.x + f.width / 2;
    const top = f.y;
    const dir = f.facing;
    const flash = f.flash > 0 && Math.floor(f.flash * 20) % 2 === 0;
    const body = flash ? '#ffffff' : f.def.body;
    const dark = f.def.dark;
    const skin = f.def.skin;
    const bob = f.state === 'idle' ? Math.sin(time * 3 + (f.kind === 'garuda' ? 0 : 2)) * 3 : 0;
    const lean = f.state === 'hit' ? -dir * 14 : f.state === 'attack' && f.move === 'kick' ? dir * 8 : 0;

    ctx.save();
    ctx.translate(cx + lean, top + bob);

    if (f.state === 'ko') {
      // Lying flat on the mat, eyes closed.
      ctx.fillStyle = body;
      roundedRect(ctx, -70, 118, 140, 26, 12);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(82 * dir, 128, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(74 * dir, 112, 16, 4);
      ctx.restore();
      return;
    }

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, FIELD.groundY - top + 8, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs: a wide silat stance, striding while walking.
    const stride = f.state === 'walk' ? Math.sin(time * 10) * 14 : 0;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 96);
    ctx.lineTo(-22 - stride, 146);
    ctx.moveTo(6, 96);
    ctx.lineTo(24 + stride, 146);
    ctx.stroke();

    // Torso: a wrapped sash over the chest.
    ctx.fillStyle = body;
    roundedRect(ctx, -26, 34, 52, 66, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.matEdge;
    ctx.fillRect(-26, 62, 52, 10);
    ctx.fillStyle = dark;
    ctx.fillRect(-26, 34, 52, 8);

    // Komodo's spiked back; Garuda's winged shoulder cloth.
    if (f.kind === 'komodo') {
      ctx.fillStyle = dark;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-dir * 26 - 6 + i * 2, 44 + i * 14);
        ctx.lineTo(-dir * 40, 38 + i * 14);
        ctx.lineTo(-dir * 26 - 6 + i * 2, 56 + i * 14);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath();
      ctx.moveTo(-dir * 24, 40);
      ctx.lineTo(-dir * 52, 30);
      ctx.lineTo(-dir * 52, 52);
      ctx.closePath();
      ctx.fill();
    }

    // Head with a headband; Garuda's sweeps up like a wing, Komodo's is a crest.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 16, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.def.accent;
    if (f.kind === 'garuda') {
      ctx.beginPath();
      ctx.moveTo(-18, 8);
      ctx.lineTo(0, -12);
      ctx.lineTo(20, 4);
      ctx.lineTo(8, 10);
      ctx.lineTo(-8, 12);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.lineTo(0, -14);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
    }
    // Eyes look toward the foe.
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(7 * dir, 14, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Arms, by state.
    ctx.strokeStyle = skin;
    ctx.lineWidth = 11;
    if (f.state === 'attack' && f.move === 'punch') {
      // Straight punch toward the foe.
      ctx.beginPath();
      ctx.moveTo(10 * dir, 52);
      ctx.lineTo(58 * dir, 52);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10 * dir, 52);
      ctx.lineTo(-24 * dir, 70);
      ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(62 * dir, 52, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.state === 'attack' && f.move === 'kick') {
      // High roundhouse: leg extended, arms out for balance.
      ctx.strokeStyle = dark;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, 96);
      ctx.lineTo(64 * dir, 58);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(8 * dir, 50);
      ctx.lineTo(30 * dir, 34);
      ctx.moveTo(-8 * dir, 50);
      ctx.lineTo(-28 * dir, 66);
      ctx.stroke();
    } else if (f.state === 'attack' && f.move === 'special') {
      // Jurus: both palms thrust forward, golden aura ring.
      ctx.strokeStyle = PALETTE.sun;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 60, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = skin;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(10 * dir, 48);
      ctx.lineTo(56 * dir, 40);
      ctx.moveTo(10 * dir, 66);
      ctx.lineTo(56 * dir, 74);
      ctx.stroke();
    } else if (f.state === 'block') {
      // Forearms crossed in front of the chest.
      ctx.beginPath();
      ctx.moveTo(-16, 44);
      ctx.lineTo(20 * dir, 66);
      ctx.moveTo(16, 44);
      ctx.lineTo(-14 * dir, 66);
      ctx.stroke();
      ctx.fillStyle = 'rgba(157, 184, 255, 0.55)';
      roundedRect(ctx, -6, 40, 34 * dir, 34, 8);
      ctx.fill();
    } else if (f.state === 'hit') {
      // Arms flung back from the blow.
      ctx.beginPath();
      ctx.moveTo(8 * dir, 50);
      ctx.lineTo(-22 * dir, 34);
      ctx.moveTo(-8 * dir, 50);
      ctx.lineTo(-30 * dir, 70);
      ctx.stroke();
    } else {
      // Guard up, fists ready.
      const guard = Math.sin(time * 3) * 2;
      ctx.beginPath();
      ctx.moveTo(12 * dir, 50);
      ctx.lineTo(26 * dir, 44 + guard);
      ctx.moveTo(-12 * dir, 50);
      ctx.lineTo(-26 * dir, 58 - guard);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + p.life / p.maxLife), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHealthBar(x, hp, flip, name, color, roundsWon) {
    ctx.fillStyle = PALETTE.hpBack;
    roundedRect(ctx, x, BAR.y, BAR.width, BAR.height, 6);
    ctx.fill();
    const frac = Math.max(0, hp / 100);
    const fillW = Math.max(0, (BAR.width - 6) * frac);
    const fillX = flip ? x + BAR.width - 3 - fillW : x + 3;
    ctx.fillStyle = frac < 0.3 ? PALETTE.hpLow : PALETTE.hpFull;
    roundedRect(ctx, fillX, BAR.y + 3, fillW, BAR.height - 6, 4);
    ctx.fill();
    // Frame and name.
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.lineWidth = 2;
    roundedRect(ctx, x, BAR.y, BAR.width, BAR.height, 6);
    ctx.stroke();
    text(name, flip ? x + BAR.width : x, BAR.y + BAR.height + 22, 20, color, flip ? 'right' : 'left', true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      const px = flip ? x + BAR.width - 14 - i * 22 : x + 14 + i * 22;
      ctx.fillStyle = i < roundsWon ? PALETTE.sun : 'rgba(255, 243, 214, 0.25)';
      ctx.beginPath();
      ctx.arc(px, BAR.y + BAR.height + 44, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state) {
    const [p1, p2] = state.fighters;
    drawHealthBar(40, p1.hp, false, p1.def.name, p1.def.accent, p1.roundsWon);
    drawHealthBar(FIELD.width - 40 - BAR.width, p2.hp, true, p2.def.name, p2.def.accent, p2.roundsWon);
    // Round timer in the middle.
    ctx.fillStyle = PALETTE.panel;
    roundedRect(ctx, FIELD.width / 2 - 44, 18, 88, 52, 8);
    ctx.fill();
    text(String(Math.ceil(state.timeLeft)), FIELD.width / 2, 56, 32, PALETTE.timer, 'center', true);
    text(`ROUND ${state.round}`, FIELD.width / 2, 96, 18, PALETTE.muted, 'center', true);
    // Special cooldown pips under each bar.
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      const ready = f.specialCooldown <= 0;
      const x = i === 0 ? 40 : FIELD.width - 40;
      text(ready ? 'JURUS SIAP (H / /)' : 'JURUS…', x, BAR.y + BAR.height + 66, 15, ready ? PALETTE.sun : PALETTE.muted, i === 0 ? 'left' : 'right', true);
    }
  }

  function drawBanner(big, small) {
    ctx.fillStyle = 'rgba(13, 10, 20, 0.45)';
    ctx.fillRect(0, 200, FIELD.width, 190);
    text(big, FIELD.width / 2, 300, 96, PALETTE.ko, 'center', true);
    if (small) text(small, FIELD.width / 2, 352, 28, PALETTE.text, 'center', true);
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = PALETTE.panel;
    roundedRect(ctx, x, y, width, height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.matEdge;
    ctx.lineWidth = 3;
    roundedRect(ctx, x, y, width, height, 14);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 122 + i * 34, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.sun, 'center', true);
  }

  /** Paint one frame: the stage, the fighters, the HUD, then a panel for the screen. */
  function draw(state, screen, extra) {
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky();
    drawFloor();
    const time = state.elapsed;
    for (const f of state.fighters) drawFighter(f, time);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(13, 10, 20, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('SILAT ARENA', FIELD.width / 2, 190, 84, PALETTE.sun, 'center', true);
      text('GARUDA vs KOMODO', FIELD.width / 2, 244, 40, PALETTE.text, 'center', true);
      text('Dua pendekar. Satu gelanggang. Best-of-3 ronde, 60 detik per ronde.', FIELD.width / 2, 300, 22, PALETTE.muted, 'center');
      text('P1 — A/D gerak · W lompat · F pukul · G tendang · H jurus · S block', FIELD.width / 2, 352, 20, PALETTE.text, 'center');
      text('P2 — ←/→ gerak · ↑ lompat · , pukul · . tendang · / jurus · ↓ block', FIELD.width / 2, 384, 20, PALETTE.text, 'center');
      text('Tekan Spasi atau klik untuk mulai', FIELD.width / 2, 448, 24, PALETTE.sun, 'center', true);
      return;
    }
    drawHud(state);
    // The K.O. banner shows mid-fight while the round is settling; once the
    // match is over the winner panel below takes its place, so the two never
    // stack on top of each other.
    if (screen === SCREEN_PLAY && (state.phase === PHASE_ROUND_END || state.phase === PHASE_MATCH_END)) {
      const w = state.roundWinner >= 0 ? state.fighters[state.roundWinner] : null;
      if (state.phase === PHASE_MATCH_END && state.matchWinner >= 0) {
        drawBanner('K.O.', `${state.fighters[state.matchWinner].def.name} MEMENANGKAN PERTARUNGAN!`);
      } else if (state.banner === 'K.O.' && w) {
        drawBanner('K.O.', `${w.def.name} memenangkan ronde ${state.round}`);
      } else if (state.banner === 'TIME' && w) {
        drawBanner('TIME!', `${w.def.name} memenangkan ronde ${state.round}`);
      } else if (state.banner === 'DRAW') {
        drawBanner('DRAW', 'Ronde diulang — tidak ada yang unggul');
      }
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Pertarungan menunggu.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_OVER) {
      const winner = extra && extra.winner >= 0 ? state.fighters[extra.winner] : null;
      drawPanel(
        winner ? `${winner.def.name} MENANG!` : 'Pertarungan Selesai',
        winner ? [winner.def.fullName, `Skor ronde ${winner.roundsWon} – ${state.fighters[1 - extra.winner].roundsWon}`] : [''],
        'Tekan Spasi atau klik untuk bertarung lagi',
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
