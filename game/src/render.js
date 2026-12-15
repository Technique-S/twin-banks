// Rendering: the whole screen in pixels, for every screen the game has. Panels are drawn
// with the same transform, so a marker's position is the same on both sides of a click.
import { FIELD, FONT, LAYOUT, THEMES } from './config.js';
import { drawScene, roundRect, clipPanel } from './draw.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HELP = 'help';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

/** Hit rectangles in logical pixels; the game and the renderer share these. */
export const HIT = {
  play: { x: 540, y: 556, w: 200, h: 64 },
  how: { x: 540, y: 476, w: 200, h: 52 },
  close: { x: 540, y: 560, w: 200, h: 52 },
  menu: { x: 1000, y: 72, w: 84, h: 34 },
  restart: { x: 1092, y: 72, w: 84, h: 34 },
  hint: { x: 1184, y: 72, w: 84, h: 34 },
  resume: { x: 540, y: 420, w: 200, h: 56 },
  restartPaused: { x: 540, y: 492, w: 200, h: 48 },
  menuPaused: { x: 540, y: 552, w: 200, h: 44 },
  again: { x: 540, y: 470, w: 200, h: 56 },
  again2: { x: 540, y: 540, w: 200, h: 48 },
  finalAgain: { x: 540, y: 560, w: 200, h: 56 },
  finalMenu: { x: 540, y: 632, w: 200, h: 48 },
};

const PANEL_A = { x: LAYOUT.marginX, y: LAYOUT.panelTop, w: LAYOUT.panelW, h: LAYOUT.panelH };
const PANEL_B = { x: LAYOUT.marginX + LAYOUT.panelW + LAYOUT.gap, y: LAYOUT.panelTop, w: LAYOUT.panelW, h: LAYOUT.panelH };

/** The cover transform from scene pixels to panel pixels (scale + offset). */
const SCALE = Math.max(PANEL_A.w / FIELD.width, PANEL_A.h / FIELD.height);
const OFFSET_X = (PANEL_A.w - FIELD.width * SCALE) / 2;
const OFFSET_Y = (PANEL_A.h - FIELD.height * SCALE) / 2;

const toPanel = (sx, sy, panel) => ({ x: panel.x + sx * SCALE + OFFSET_X, y: panel.y + sy * SCALE + OFFSET_Y });

const FONT_FAMILY = FONT.family;
const text = (ctx, str, x, y, size, color, { weight = 'bold', align = 'left', baseline = 'alphabetic', family = FONT_FAMILY } = {}) => {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
};

const round = (ctx, x, y, w, h, r) => roundRect(ctx, x, y, w, h, r);

function drawPlay(ctx, state, t) {
  const level = state.level;
  const theme = THEMES[level.themeIndex];
  const left = { x: PANEL_A.x + 6, y: PANEL_A.y + 6, w: PANEL_A.w - 12, h: PANEL_A.h - 12 };
  const right = { x: PANEL_B.x + 6, y: PANEL_B.y + 6, w: PANEL_B.w - 12, h: PANEL_B.h - 12 };

  // HUD plate
  round(ctx, 16, 16, 1248, 104, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  text(ctx, theme.name, 40, 52, 26, '#f2f6ff');
  text(ctx, `Level ${level.levelIndex + 1} of 3 · ${level.label}`, 40, 84, 18, 'rgba(220,232,250,0.78)', { weight: 'normal' });

  const leftCount = level.count - state.found.size;
  text(ctx, `Find ${level.count} · ${state.found.size} found`, 640, 56, 28, '#ffffff', { align: 'center' });
  text(ctx, `${leftCount} difference${leftCount === 1 ? '' : 's'} left`, 640, 90, 18, 'rgba(220,232,250,0.8)', { align: 'center', weight: 'normal' });

  const low = state.timeLeft <= 10;
  const timerColor = low ? '#ff8f8f' : '#ffd97a';
  text(ctx, formatTime(state.timeLeft), 1240, 58, 30, timerColor, { align: 'right' });
  if (low) {
    ctx.globalAlpha = 0.45 + 0.45 * Math.abs(Math.sin(t * 6));
    text(ctx, 'time!', 1240, 90, 18, '#ff8f8f', { align: 'right' });
    ctx.globalAlpha = 1;
  }

  // buttons
  button(ctx, HIT.menu, 'Menu', 'rgba(255,255,255,0.10)', '#e8eefc');
  button(ctx, HIT.restart, 'Restart', 'rgba(255,255,255,0.10)', '#e8eefc');
  button(ctx, HIT.hint, 'Hint', 'rgba(255,214,120,0.18)', '#ffd97a');

  // panels
  drawPanel(ctx, level.base, level.themeIndex, left, 'Original', t);
  drawPanel(ctx, level.target, level.themeIndex, right, 'Changed', t);

  // markers on the differences found, at the item's place on each side
  for (const id of state.found) {
    const base = level.base.find((it) => it.id === id);
    const target = level.target.find((it) => it.id === id);
    if (!base && !target) continue;
    const baseCenter = base ? centerOf(base) : null;
    const targetCenter = target ? centerOf(target) : null;
    if (baseCenter) {
      const p = toPanel(baseCenter.x, baseCenter.y, PANEL_A);
      ring(ctx, p.x, p.y, 26, '#7dffb0', t, 1);
    }
    if (targetCenter) {
      const p = toPanel(targetCenter.x, targetCenter.y, PANEL_B);
      ring(ctx, p.x, p.y, 26, '#7dffb0', t, 1);
    }
  }

  // bottom strip: progress, instruction, misses
  const barY = 580;
  round(ctx, 24, barY, 1232, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  const frac = level.count ? state.found.size / level.count : 0;
  if (frac > 0) {
    round(ctx, 24, barY, Math.max(18, 1232 * frac), 18, 9);
    ctx.fillStyle = '#7dffb0';
    ctx.fill();
  }
  text(ctx, `${state.found.size} of ${level.count} found`, 24, 634, 20, '#dfe8f7', { weight: 'normal' });
  text(ctx, 'Click a difference in either picture', 1256, 634, 20, 'rgba(220,232,250,0.8)', { align: 'right', weight: 'normal' });
  text(ctx, `Misses: ${state.misses}`, 24, 676, 18, 'rgba(220,232,250,0.65)', { weight: 'normal' });
  text(ctx, 'A hint costs 10 seconds', 1256, 676, 18, 'rgba(220,232,250,0.65)', { align: 'right', weight: 'normal' });
}

function drawPanel(ctx, items, themeIndex, p, label, t) {
  round(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fillStyle = '#0b1424';
  ctx.fill();
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.clip();
  // cover the panel with the scene, top-left aligned, identical on both sides
  ctx.translate(p.x, p.y);
  ctx.scale(SCALE, SCALE);
  ctx.translate(-OFFSET_X, -OFFSET_Y);
  drawScene(ctx, items, themeIndex, t);
  ctx.restore();
  const chipW = 96;
  round(ctx, p.x + p.w - chipW - 12, p.y + 12, chipW, 26, 13);
  ctx.fillStyle = 'rgba(6,12,22,0.66)';
  ctx.fill();
  text(ctx, label, p.x + p.w - chipW / 2 - 12, p.y + 31, 15, 'rgba(240,246,255,0.92)', { align: 'center' });
}

function centerOf(it) {
  return { x: it.x + it.w / 2, y: it.y + it.h / 2 };
}

function ring(ctx, x, y, r, color, t, alpha) {
  const pulse = 1 + Math.sin(t * 5) * 0.08;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(6,16,12,0.55)';
  ctx.beginPath();
  ctx.arc(x, y, r * pulse - 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse - 9, 0, Math.PI * 2);
  ctx.stroke();
  // a check
  ctx.beginPath();
  ctx.moveTo(x - 9, y);
  ctx.lineTo(x - 2, y + 8);
  ctx.lineTo(x + 10, y - 9);
  ctx.stroke();
  ctx.restore();
}

function button(ctx, b, label, fill, color) {
  round(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 6, 19, color, { align: 'center' });
}

function drawTitle(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#0b1020');
  g.addColorStop(0.55, '#14203a');
  g.addColorStop(1, '#0b1020');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // two thin rules where the two pictures will sit, as a hint at the game
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, 420);
  ctx.lineTo(980, 420);
  ctx.moveTo(640, 300);
  ctx.lineTo(640, 540);
  ctx.stroke();

  text(ctx, 'Twin Banks', 640, 250, 76, '#ffffff', { align: 'center' });
  text(ctx, 'Find the differences between two pictures of the same place', 640, 306, 24, 'rgba(220,232,250,0.9)', { align: 'center', weight: 'normal' });
  text(ctx, 'Three levels · 21 differences to find', 640, 344, 20, 'rgba(220,232,250,0.72)', { align: 'center', weight: 'normal' });
  text(ctx, 'Level 1 Riverside at Dusk    Level 2 Orchard in the Morning    Level 3 Harbor Evening', 640, 404, 17, 'rgba(200,216,240,0.66)', { align: 'center', weight: 'normal' });

  if (state.best > 0) text(ctx, `Best score: ${state.best}`, 640, 396, 22, '#ffd97a', { align: 'center' });

  button(ctx, HIT.play, 'Play', 'rgba(125,255,176,0.22)', '#b6ffcd');
  button(ctx, HIT.how, 'How to play', 'rgba(255,255,255,0.10)', '#e8eefc');
  text(ctx, 'Click or tap a difference in either picture', 640, 680, 18, 'rgba(220,232,250,0.6)', { align: 'center', weight: 'normal' });
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,8,16,0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  round(ctx, 240, 110, 800, 520, 20);
  ctx.fillStyle = '#121c30';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'How to play', 640, 186, 40, '#ffffff', { align: 'center' });
  const lines = [
    'The two pictures show the same place at the same moment.',
    'One of them has a few differences: an object moved, a small',
    'object missing, an extra one, or a colour changed.',
    'Click or tap a difference in either picture to mark it.',
    'Find them all before the timer runs out.',
    'A hint costs 10 seconds and marks one difference for you.',
    'Misses cost time too, so click only what you are sure of.',
    '',
    'Keys: H hint · R restart · Esc menu',
  ];
  let y = 262;
  for (const line of lines) {
    text(ctx, line, 640, y, 22, 'rgba(230,238,252,0.94)', { align: 'center', weight: 'normal' });
    y += 40;
  }
  button(ctx, HIT.close, 'Got it', 'rgba(125,255,176,0.22)', '#b6ffcd');
}

function drawPaused(ctx, state, t) {
  drawPlay(ctx, state, t);
  ctx.fillStyle = 'rgba(4,8,16,0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  round(ctx, 390, 210, 500, 380, 20);
  ctx.fillStyle = '#121c30';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();
  text(ctx, 'Paused', 640, 300, 44, '#ffffff', { align: 'center' });
  text(ctx, `${state.found.size} of ${state.level.count} found`, 640, 350, 22, 'rgba(230,238,252,0.9)', { align: 'center', weight: 'normal' });
  button(ctx, HIT.resume, 'Resume', 'rgba(125,255,176,0.22)', '#b6ffcd');
  button(ctx, HIT.restartPaused, 'Restart this level', 'rgba(255,255,255,0.10)', '#e8eefc');
  button(ctx, HIT.menuPaused, 'Menu', 'rgba(255,255,255,0.10)', '#e8eefc');
}

function drawResults(ctx, state, t) {
  drawPlay(ctx, state, t);
  ctx.fillStyle = 'rgba(4,8,16,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const final = state.levelIndex >= 2 && state.result === 'cleared';
  round(ctx, 340, 190, 600, 380, 20);
  ctx.fillStyle = '#121c30';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();
  text(ctx, final ? 'All three levels cleared' : state.result === 'cleared' ? 'Level cleared' : 'Out of time', 640, 270, 40, '#ffffff', { align: 'center' });
  const rows = [
    [`Found`, `${state.found.size} of ${state.level.count}`],
    [`Time`, formatTime(state.elapsed ?? 0)],
    [`Misses`, `${state.misses}`],
    [`Best this level`, `${state.bestForLevel}`],
  ];
  let y = 330;
  for (const [k, v] of rows) {
    text(ctx, k, 440, y, 22, 'rgba(220,232,250,0.85)', { weight: 'normal' });
    text(ctx, v, 840, y, 22, '#ffffff', { align: 'right' });
    y += 44;
  }
  if (final) {
    button(ctx, HIT.finalAgain, 'Play again', 'rgba(125,255,176,0.22)', '#b6ffcd');
    button(ctx, HIT.finalMenu, 'Menu', 'rgba(255,255,255,0.10)', '#e8eefc');
  } else {
    button(ctx, HIT.again, 'Play again', 'rgba(125,255,176,0.22)', '#b6ffcd');
    button(ctx, HIT.again2, 'Menu', 'rgba(255,255,255,0.10)', '#e8eefc');
  }
}

export function draw(ctx, state, t) {
  if (state.screen === SCREEN_TITLE) return drawTitle(ctx, state, t);
  if (state.screen === SCREEN_HELP) return drawHelp(ctx);
  if (state.screen === SCREEN_PLAY) return drawPlay(ctx, state, t);
  if (state.screen === SCREEN_PAUSED) return drawPaused(ctx, state, t);
  return drawResults(ctx, state, t);
}

export function hitTest(x, y) {
  for (const [id, b] of Object.entries(HIT)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return id;
  }
  return null;
}

export function panelAt(x, y) {
  if (x >= PANEL_A.x && x <= PANEL_A.x + PANEL_A.w && y >= PANEL_A.y && y <= PANEL_A.y + PANEL_A.h) return 'left';
  if (x >= PANEL_B.x && x <= PANEL_B.x + PANEL_B.w && y >= PANEL_B.y && y <= PANEL_B.y + PANEL_B.h) return 'right';
  return null;
}

export function toScene(x, y, side) {
  const panel = side === 'left' ? PANEL_A : PANEL_B;
  return {
    x: (x - panel.x - OFFSET_X) / SCALE,
    y: (y - panel.y - OFFSET_Y) / SCALE,
  };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}