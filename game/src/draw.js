// The scene painter: one function draws a whole picture (sky, water, land, every object),
// so the left and right panels can never drift apart except where an edit changed an object.

import { THEMES } from './config.js';

const W = 1280;
const H = 720;
const GROUND = 560;

const PALETTES = [
  {
    tree: '#2b4a3b', treeLight: '#3a5c48', trunk: '#4a3428',
    wall: '#8a6a52', wall2: '#7d6a7a', roof: '#b05a4a',
    windowLit: '#ffd27a', windowDark: '#39424e',
    boat: '#c96f4a', sail: '#e8d9c0', fence: '#6b5a4a', lamp: '#ffd27a',
    bench: '#7a5a44', painting: '#4a6b83',
    mountainFar: '#3a4a5e', mountainNear: '#2b3a4a',
  },
  {
    tree: '#3f7a4a', treeLight: '#5c9a5c', trunk: '#5a4030',
    wall: '#a8855f', wall2: '#8f7f8f', roof: '#c06a4a',
    windowLit: '#ffe9a3', windowDark: '#3f4a55',
    boat: '#d08050', sail: '#f2e6cc', fence: '#7a6a50', lamp: '#ffe9a3',
    bench: '#8a6a4a', painting: '#5a8a6a',
    mountainFar: '#5a7a8a', mountainNear: '#46606a',
  },
  {
    tree: '#274456', treeLight: '#33586b', trunk: '#3a2f2a',
    wall: '#5f6b7a', wall2: '#6b6470', roof: '#a85a4a',
    windowLit: '#ffcf6b', windowDark: '#2c3644',
    boat: '#3f7a8a', sail: '#dfe6ea', fence: '#5a5a60', lamp: '#ffcf6b',
    bench: '#5a5a60', painting: '#3f6b8a',
    mountainFar: '#2b3a4e', mountainNear: '#1f2b3a',
  },
];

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

function drawSun(ctx, pal, t) {
  const x = 1080;
  const y = 132;
  const r = 46;
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,214,140,0.55)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawMountains(ctx, pal) {
  ctx.fillStyle = pal.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 330);
  ctx.lineTo(360, 520);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(260, 520);
  ctx.lineTo(560, 270);
  ctx.lineTo(860, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.mountainNear;
  ctx.beginPath();
  ctx.moveTo(700, 520);
  ctx.lineTo(980, 360);
  ctx.lineTo(1280, 520);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, theme, pal, t) {
  if (theme.water) {
    const water = ctx.createLinearGradient(0, GROUND, 0, H);
    water.addColorStop(0, theme.water[0]);
    water.addColorStop(1, theme.water[1]);
    ctx.fillStyle = water;
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const y = GROUND + 18 + i * 22 + Math.sin(t * 0.8 + i) * 2;
      const x = (i * 233 + t * 12) % (W + 120) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 90, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = theme.bank || pal.bank || '#4b7a45';
    ctx.beginPath();
    ctx.moveTo(0, 540);
    ctx.bezierCurveTo(240, 500, 420, 570, 700, 530);
    ctx.bezierCurveTo(940, 500, 1120, 560, 1280, 525);
    ctx.lineTo(1280, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTree(ctx, obj, pal) {
  const s = obj.s || 1;
  ctx.strokeStyle = pal.trunk;
  ctx.lineWidth = 10 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(obj.x, GROUND);
  ctx.lineTo(obj.x, GROUND - 70 * s);
  ctx.stroke();
  ctx.fillStyle = obj.type === 'treeLight' ? pal.treeLight : pal.tree;
  const cx = obj.x;
  const cy = GROUND - 95 * s;
  for (const [dx, dy, r] of [[-0.45, 0.15, 0.62], [0.45, 0.1, 0.6], [0, -0.18, 0.72]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * 46 * s, cy + dy * 40 * s, r * 46 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHouse(ctx, obj, pal) {
  const w = obj.w;
  const h = obj.h;
  const x = obj.x - w / 2;
  const y = GROUND - h;
  ctx.fillStyle = obj.wall === 'wall2' ? pal.wall2 : pal.wall;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = pal.roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(obj.x, y - h * 0.55);
  ctx.lineTo(x + w + 14, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = obj.lit ? pal.windowLit : pal.windowDark;
  roundRect(ctx, x + w * 0.18, y + h * 0.28, w * 0.2, h * 0.3, 3);
  ctx.fill();
  roundRect(ctx, x + w * 0.62, y + h * 0.28, w * 0.2, h * 0.3, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, obj.x - w * 0.12, GROUND - h * 0.42, w * 0.24, h * 0.42, 4);
  ctx.fill();
}

function drawBoat(ctx, obj, pal, t) {
  const s = obj.s || 1;
  const y = obj.y + Math.sin(t * 1.6 + obj.x) * 2;
  ctx.fillStyle = pal.boat;
  ctx.beginPath();
  ctx.moveTo(obj.x - 70 * s, y);
  ctx.quadraticCurveTo(obj.x, y + 34 * s, obj.x + 70 * s, y);
  ctx.quadraticCurveTo(obj.x, y + 12 * s, obj.x - 70 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.trunk;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(obj.x, y);
  ctx.lineTo(obj.x, y - 90 * s);
  ctx.stroke();
  ctx.fillStyle = pal.sail;
  ctx.beginPath();
  ctx.moveTo(obj.x + 4, y - 84 * s);
  ctx.lineTo(obj.x + 4, y - 10 * s);
  ctx.lineTo(obj.x + 52 * s, y - 20 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(obj.x - 4, y - 80 * s);
  ctx.lineTo(obj.x - 4, y - 10 * s);
  ctx.lineTo(obj.x - 40 * s, y - 24 * s);
  ctx.closePath();
  ctx.fill();
}

function drawFence(ctx, obj, pal) {
  ctx.strokeStyle = pal.fence;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(obj.x, obj.y + 30);
  ctx.lineTo(obj.x + obj.w, obj.y + 30);
  ctx.moveTo(obj.x, obj.y + 6);
  ctx.lineTo(obj.x + obj.w, obj.y + 6);
  ctx.stroke();
  ctx.fillStyle = pal.fence;
  const posts = Math.max(3, Math.round(obj.w / 46));
  for (let i = 0; i <= posts; i += 1) {
    const x = obj.x + (i / posts) * obj.w;
    ctx.fillRect(x - 5, obj.y - 20, 10, 56);
  }
}

function drawLamp(ctx, obj, pal, t) {
  const h = obj.h || 120;
  ctx.strokeStyle = pal.trunk;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(obj.x, GROUND);
  ctx.lineTo(obj.x, obj.y);
  ctx.stroke();
  const pulse = 0.75 + Math.sin(t * 2 + obj.x) * 0.25;
  ctx.fillStyle = pal.lamp;
  ctx.beginPath();
  ctx.arc(obj.x, obj.y, 16 * pulse, 0, Math.PI * 2);
  ctx.fill();
  const glow = ctx.createRadialGradient(obj.x, obj.y, 6, obj.x, obj.y, 90);
  glow.addColorStop(0, 'rgba(255,220,140,0.45)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(obj.x - 100, obj.y - 100, 200, 200);
}

function drawBench(ctx, obj, pal) {
  const w = obj.w;
  ctx.fillStyle = pal.bench;
  roundRect(ctx, obj.x, obj.y - 34, w, 16, 6);
  ctx.fill();
  roundRect(ctx, obj.x + 8, obj.y - 92, w - 16, 18, 6);
  ctx.fill();
  ctx.fillStyle = pal.trunk;
  ctx.fillRect(obj.x + 14, obj.y - 18, 12, 20);
  ctx.fillRect(obj.x + w - 26, obj.y - 18, 12, 20);
}

function drawPainting(ctx, obj, pal) {
  const x = obj.x;
  const y = obj.y;
  const w = obj.w;
  const h = obj.h;
  ctx.fillStyle = '#d8c9a8';
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 4);
  ctx.fill();
  ctx.fillStyle = pal.painting;
  roundRect(ctx, x, y, w, h, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(x + 12, y + 12, w - 24, h * 0.35);
  ctx.fillStyle = '#2b4a3b';
  ctx.beginPath();
  ctx.arc(x + w * 0.68, y + h * 0.62, 14, 0, Math.PI * 2);
  ctx.fill();
}

function drawObject(ctx, obj, pal, t) {
  switch (obj.type) {
    case 'tree':
    case 'treeLight':
      return drawTree(ctx, obj, pal);
    case 'house':
      return drawHouse(ctx, obj, pal);
    case 'boat':
      return drawBoat(ctx, obj, pal, t);
    case 'fence':
      return drawFence(ctx, obj, pal);
    case 'lamp':
      return drawLamp(ctx, obj, pal, t);
    case 'bench':
      return drawBench(ctx, obj, pal);
    case 'painting':
      return drawPainting(ctx, obj, pal);
    default:
      return null;
  }
}

/** Draw one complete picture of a scene. */
export function drawScene(ctx, items, themeIndex, t) {
  const theme = THEMES[themeIndex] || THEMES[0];
  const pal = PALETTES[themeIndex] || PALETTES[0];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  theme.sky.forEach((color, i) => sky.addColorStop(i / (theme.sky.length - 1), color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawSun(ctx, pal, t);
  drawMountains(ctx, pal);
  drawGround(ctx, theme, pal, t);
  for (const obj of items) drawObject(ctx, obj, pal, t);
}