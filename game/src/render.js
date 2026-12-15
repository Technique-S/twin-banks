// Every screen and every clickable rectangle lives here, so the game and the painter agree.
// The playfield is 1280x720 logical pixels; the canvas is scaled to the window by game.js.

import { LAYOUT, FONT, BUTTON } from './config.js';
import { drawScene } from './draw.js';

export const SCREEN = { TITLE: 'title', HELP: 'help', PLAY: 'play', PAUSED: 'paused', RESULTS: 'results' };

const PANELS = [
  { x: LAYOUT.marginX, y: LAYOUT.panelTop, w: LAYOUT.panelW, h: LAYOUT.panelH },
  { x: LAYOUT.marginX + LAYOUT.panelW + LAYOUT.gap, y: LAYOUT.panelTop, w: LAYOUT.panelW, h: LAYOUT.panelH },
];

export const HIT = {
  hint: BUTTON.hint,
  restart: BUTTON.restart,
  menu: BUTTON.menu,
  play: BUTTON.play,
  how: BUTTON.how,
  again: BUTTON.again,
  close: BUTTON.close,
  resume: { x: 540, y: 520, w: 200, h: 62 },
  menu2: { x: 540, y: 600, w: 200, h: 62 },
};

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function panelAt(x, y) {
  for (let i = 0; i < PANELS.length; i += 1) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return i;
  }
  return -1;
}

/** Panel-local or logical coordinates to scene coordinates; null when not on a panel. */
export function toScene(x, y) {
  const panel = panelAt(x, y);
  if (panel < 0) return null;
  const p = PANELS[panel];
  const scale = Math.min(LAYOUT.panelW / 1280, LAYOUT.panelH / 720);
  const drawnW = 1280 * scale;
  const drawnH = 720 * scale;
  const offX = p.x + (LAYOUT.panelW - drawnW) / 2;
  const offY = p.y + (LAYOUT.panelH - drawnH) / 2;
  return { panel, sx: (x - offX) / scale, sy: (y - offY) / scale };
}

export function text(ctx, str, x, y, size, color, opts = {}) {
  const { align = 'left', weight = 'bold', family = FONT.family } = opts;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  ctx.fillText(str, x, y);
  return ctx.measureText(str).width;
}

function plate(ctx, x, y, w, h, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha ?? 1;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function button(ctx, rect, label, opts = {}) {
  const { primary = false } = opts;
  plate(ctx, rect.x, rect.y, rect.w, rect.h, primary ? '#2f7d6a' : '#1b2434', 0.96);
  ctx.strokeStyle = primary ? '#7fe0b8' : '#3a4660';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8, 24, '#f2f6ff', { align: 'center' });
}

function drawHud(ctx, state) {
  plate(ctx, 0, 0, 1280, LAYOUT.hudHeight, '#0b1220', 0.92);
  text(ctx, state.levelLabel, 24, 52, FONT.hud, '#dbe6ff');
  text(ctx, `Found ${state.found.size} of ${state.count}`, 24, 88, FONT.small, '#9fb2d0');
  text(ctx, `Time ${formatTime(state.timeLeft)}`, 1256, 52, FONT.hud, '#ffd27a', { align: 'right' });
  text(ctx, `Misses ${state.misses}`, 1256, 88, FONT.small, '#9fb2d0', { align: 'right' });
  button(ctx, HIT.menu, 'Menu', {});
  button(ctx, HIT.restart, 'Restart', {});
  button(ctx, HIT.hint, 'Hint', {});
}

function drawPanel(ctx, state, index, t) {
  const p = PANELS[index];
  const scale = Math.min(LAYOUT.panelW / 1280, LAYOUT.panelH / 720);
  const drawnW = 1280 * scale;
  const drawnH = 720 * scale;
  const offX = p.x + (LAYOUT.panelW - drawnW) / 2;
  const offY = p.y + (LAYOUT.panelH - drawnH) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y, p.w, p.h);
  ctx.clip();
  ctx.fillStyle = '#070b12';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);
  drawScene(ctx, index === 0 ? state.base : state.target, state.themeIndex, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  for (const edit of state.edits) {
    if (!state.found.has(edit.id)) continue;
    for (const hit of edit.hits) {
      const hx = offX + hit.x * scale;
      const hy = offY + hit.y * scale;
      const hr = hit.r * scale;
      ctx.strokeStyle = 'rgba(120,255,190,0.95)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,255,190,0.25)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(hx, hy, hr + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(140,170,220,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
}

function drawPlay(ctx, state, t) {
  drawHud(ctx, state);
  drawPanel(ctx, state, 0, t);
  drawPanel(ctx, state, 1, t);

  const barY = 580;
  plate(ctx, 24, barY, 1232, 18, '#1b2434', 1);
  const frac = state.count ? state.found.size / state.count : 0;
  plate(ctx, 24, barY, Math.round(1232 * frac), 18, '#3fae8a', 1);

  text(ctx, `${state.found.size} of ${state.count} found`, 24, 640, FONT.body, '#dbe6ff');
  text(ctx, 'Click a difference in either picture', 1256, 640, FONT.body, '#9fb2d0', { align: 'right' });
  text(ctx, `Misses: ${state.misses}`, 24, 684, FONT.small, '#9fb2d0');
  text(ctx, 'A hint costs 10 seconds', 1256, 684, FONT.small, '#9fb2d0', { align: 'right' });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, 1280, 720);
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, 'rgba(12,24,44,0.95)');
  sky.addColorStop(1, 'rgba(6,9,16,0.98)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  text(ctx, 'Twin Banks', 640, 250, FONT.title, '#f2f6ff', { align: 'center' });
  text(ctx, 'Find the differences between the two pictures.', 640, 310, 24, '#9fb2d0', { align: 'center', weight: 'normal' });
  text(ctx, 'Three levels · 21 differences to find', 640, 350, 20, '#9fb2d0', { align: 'center', weight: 'normal' });
  text(ctx, 'Level 1 Riverside at Dusk    Level 2 Orchard in the Morning    Level 3 Harbor Evening', 640, 404, 17, '#8fa3c0', { align: 'center', weight: 'normal' });

  button(ctx, HIT.how, 'How to play', {});
  button(ctx, HIT.play, 'Play', { primary: true });

  if (state.best > 0) text(ctx, `Best score ${state.best}`, 640, 690, 18, '#ffd27a', { align: 'center' });
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,8,16,0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  plate(ctx, 240, 120, 800, 480, '#121a2b', 0.98);
  text(ctx, 'How to play', 640, 190, 40, '#f2f6ff', { align: 'center' });
  text(ctx, 'Two pictures show the same scene. Some things have moved, been removed, been added, or changed colour.', 640, 250, 22, '#dbe6ff', { align: 'center', weight: 'normal' });
  text(ctx, 'Click a difference in either picture to mark it found.', 640, 300, 22, '#dbe6ff', { align: 'center', weight: 'normal' });
  text(ctx, 'Find them all before the timer runs out.', 640, 344, 22, '#dbe6ff', { align: 'center', weight: 'normal' });
  text(ctx, 'A wrong click costs time, and so does a hint.', 640, 388, 22, '#dbe6ff', { align: 'center', weight: 'normal' });
  text(ctx, 'You can pause with the Menu button and restart anytime.', 640, 432, 22, '#dbe6ff', { align: 'center', weight: 'normal' });
  button(ctx, HIT.close, 'Back', {});
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,16,0.75)';
  ctx.fillRect(0, 0, 1280, 720);
  plate(ctx, 340, 200, 600, 340, '#121a2b', 0.98);
  text(ctx, 'Paused', 640, 290, 40, '#f2f6ff', { align: 'center' });
  text(ctx, `${state.levelLabel} · ${state.found.size} of ${state.count} found`, 640, 344, 22, '#9fb2d0', { align: 'center', weight: 'normal' });
  button(ctx, HIT.resume, 'Resume', { primary: true });
  button(ctx, HIT.menu2, 'Menu', {});
}

function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(4,8,16,0.8)';
  ctx.fillRect(0, 0, 1280, 720);
  plate(ctx, 300, 140, 680, 460, '#121a2b', 0.98);
  const cleared = state.result === 'cleared';
  text(ctx, cleared ? 'Cleared' : "Out of time", 640, 230, 44, cleared ? '#7fe0b8' : '#ff9a8a', { align: 'center' });
  text(ctx, state.levelLabel, 640, 286, 24, '#9fb2d0', { align: 'center', weight: 'normal' });
  text(ctx, `${state.found.size} of ${state.count} found`, 640, 340, 26, '#dbe6ff', { align: 'center' });
  text(ctx, `Misses: ${state.misses}`, 640, 382, 22, '#9fb2d0', { align: 'center', weight: 'normal' });
  text(ctx, `Score: ${state.score}`, 640, 428, 28, '#ffd27a', { align: 'center' });
  text(ctx, `Best: ${state.best}`, 640, 468, 22, '#9fb2d0', { align: 'center', weight: 'normal' });
  button(ctx, HIT.again, 'Play again', { primary: true });
  button(ctx, HIT.menu2, 'Menu', {});
}

export function draw(ctx, state, t) {
  if (state.screen === SCREEN.TITLE) return drawTitle(ctx, state);
  if (state.screen === SCREEN.HELP) return drawHelp(ctx);
  if (state.screen === SCREEN.PAUSED) return drawPaused(ctx, state);
  if (state.screen === SCREEN.RESULTS) return drawResults(ctx, state);
  return drawPlay(ctx, state, t);
}