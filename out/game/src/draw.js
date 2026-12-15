// Drawing only: a scene's plain objects in, pixels out. Every panel is the same function
// fed either the base list or the edited list, which is what makes the two pictures match
// except for the differences. The background is a function of the theme and the clock, so
// water shimmer and glow breathe the same way in both panels.
import { FIELD, THEMES } from './config.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function clipPanel(ctx, px, py, pw, ph) {
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.clip();
}

const skyGradient = (ctx, stops, top, bottom) => {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, FIELD.width, bottom - top);
};

const waterGradient = (ctx, stops) => {
  const g = ctx.createLinearGradient(0, 470, 0, 720);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 470, FIELD.width, 250);
};

function drawBackground(ctx, theme, t) {
  const palette = THEMES[theme].sky;
  if (theme === 'river') {
    skyGradient(ctx, [[0, palette[0]], [0.55, palette[1]], [0.8, palette[2]], [1, palette[3]]], 0, 470);
    // a low sun's glow behind the ridgelines
    const glow = ctx.createRadialGradient(1010, 430, 20, 1010, 430, 320);
    glow.addColorStop(0, 'rgba(255,217,160,0.55)');
    glow.addColorStop(1, 'rgba(255,217,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(600, 120, 820, 620);
    // far ridgelines
    ctx.fillStyle = '#2b4660';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(0, 330);
    ctx.lineTo(170, 250);
    ctx.lineTo(330, 380);
    ctx.lineTo(470, 300);
    ctx.lineTo(640, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d3550';
    ctx.beginPath();
    ctx.moveTo(380, 470);
    ctx.lineTo(380, 360);
    ctx.lineTo(560, 240);
    ctx.lineTo(740, 400);
    ctx.lineTo(900, 300);
    ctx.lineTo(1120, 470);
    ctx.closePath();
    ctx.fill();
    // far bank
    ctx.fillStyle = '#2a4a3f';
    ctx.fillRect(0, 470, FIELD.width, 96);
    // water
    waterGradient(ctx, [[0, '#14324a'], [0.5, '#1d4a63'], [1, '#2b6b86']]);
    // near bank
    ctx.fillStyle = '#2a4a3f';
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(0, 664);
    for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, 664 + Math.sin(x / 90) * 7);
    ctx.lineTo(FIELD.width, 720);
    ctx.closePath();
    ctx.fill();
    // water shimmer, identical in both panels
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#bfe3f2';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row += 1) {
      const y = 560 + row * 20;
      const phase = Math.sin(t * 0.8 + row) * 6;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 40) {
        const xx = x + phase * Math.sin(x / 120 + row);
        if (x === 0) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (theme === 'orchard') {
    skyGradient(ctx, [[0, palette[0]], [0.5, palette[1]], [1, palette[2]]], 0, 470);
    const glow = ctx.createRadialGradient(240, 200, 20, 240, 200, 300);
    glow.addColorStop(0, 'rgba(255,240,184,0.6)');
    glow.addColorStop(1, 'rgba(255,240,184,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 900, 720);
    ctx.fillStyle = '#7fa9c9';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(0, 380);
    ctx.lineTo(220, 300);
    ctx.lineTo(420, 420);
    ctx.lineTo(620, 330);
    ctx.lineTo(820, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d8fae';
    ctx.beginPath();
    ctx.moveTo(500, 470);
    ctx.lineTo(500, 380);
    ctx.lineTo(700, 300);
    ctx.lineTo(900, 420);
    ctx.lineTo(1120, 340);
    ctx.lineTo(1280, 470);
    ctx.closePath();
    ctx.fill();
    // field
    ctx.fillStyle = '#4b7a45';
    ctx.fillRect(0, 470, FIELD.width, 250);
    ctx.fillStyle = '#55874e';
    for (let row = 0; row < 4; row += 1) {
      ctx.beginPath();
      ctx.ellipse(0, 520 + row * 60, 900, 40 + row * 14, 0, 0, TAU);
      ctx.fill();
    }
  } else {
    skyGradient(ctx, [[0, palette[0]], [0.5, palette[1]], [1, palette[2]]], 0, 420);
    // a moon's glow
    const glow = ctx.createRadialGradient(1080, 180, 20, 1080, 180, 320);
    glow.addColorStop(0, 'rgba(255,217,176,0.45)');
    glow.addColorStop(1, 'rgba(255,217,176,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(700, 0, 800, 620);
    ctx.fillStyle = '#2b3f5c';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(0, 340);
    ctx.lineTo(200, 260);
    ctx.lineTo(420, 400);
    ctx.lineTo(640, 300);
    ctx.lineTo(860, 420);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d2b42';
    ctx.beginPath();
    ctx.moveTo(520, 420);
    ctx.lineTo(520, 330);
    ctx.lineTo(720, 250);
    ctx.lineTo(920, 390);
    ctx.lineTo(1140, 300);
    ctx.lineTo(1280, 420);
    ctx.closePath();
    ctx.fill();
    waterGradient(ctx, [[0, '#10243a'], [0.5, '#1b3d5c'], [1, '#2f5d7d']]);
    // waterline haze
    const haze = ctx.createLinearGradient(0, 420, 0, 520);
    haze.addColorStop(0, 'rgba(255,217,176,0.22)');
    haze.addColorStop(1, 'rgba(255,217,176,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 420, FIELD.width, 120);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#cfe3f2';
    ctx.lineWidth = 2;
    for (let row = 0; row < 10; row += 1) {
      const y = 450 + row * 26;
      const phase = Math.sin(t * 0.7 + row) * 8;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 40) {
        const xx = x + phase * Math.sin(x / 140 + row);
        if (x === 0) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSun(ctx, it) {
  const r = it.r ?? Math.min(it.w, it.h) / 2;
  const x = it.x + it.w / 2;
  const y = it.y + it.h / 2;
  const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3);
  halo.addColorStop(0, 'rgba(255,240,200,0.85)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = it.c2;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.72, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawCloud(ctx, it) {
  ctx.fillStyle = it.c1;
  const x = it.x, y = it.y, w = it.w, h = it.h;
  const s = it.s ?? 1;
  const parts = [
    [0.30, 0.62, 0.34], [0.46, 0.52, 0.42], [0.62, 0.60, 0.30], [0.44, 0.70, 0.46],
  ];
  for (const [px, py, pr] of parts) {
    ctx.beginPath();
    ctx.ellipse(x + w * px, y + h * py, w * pr, h * pr * 0.8, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.45, y + h * 0.95, w * 0.55, h * 0.22, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  void s;
}

function drawMountain(ctx, it) {
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.moveTo(it.x, it.y);
  ctx.lineTo(it.x + it.w * 0.5, it.y - it.h);
  ctx.lineTo(it.x + it.w, it.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(it.x + it.w * 0.5, it.y - it.h);
  ctx.lineTo(it.x + it.w * 0.62, it.y - it.h * 0.42);
  ctx.lineTo(it.x + it.w * 0.5, it.y - it.h * 0.3);
  ctx.lineTo(it.x + it.w * 0.4, it.y - it.h * 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawHill(ctx, it) {
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.moveTo(it.x, it.y);
  ctx.quadraticCurveTo(it.x + it.w * 0.5, it.y - it.h, it.x + it.w, it.y);
  ctx.closePath();
  ctx.fill();
}

function drawTree(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x + it.w / 2;
  const base = it.y;
  const trunkH = 70 * s;
  ctx.fillStyle = it.c2;
  ctx.fillRect(x - 10 * s, base - trunkH, 20 * s, trunkH);
  const leaves = [
    [0, -trunkH - 46 * s, 52 * s],
    [-34 * s, -trunkH - 10 * s, 40 * s],
    [34 * s, -trunkH - 10 * s, 40 * s],
  ];
  for (const [ox, oy, r] of leaves) {
    ctx.fillStyle = it.c1;
    ctx.beginPath();
    ctx.arc(x + ox, base + oy, r, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(x - 12 * s, base - trunkH - 52 * s, 26 * s, 0, TAU);
  ctx.fill();
}

function drawBush(ctx, it) {
  const s = it.s ?? 1;
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.ellipse(it.x + it.w / 2, it.y - 34 * s, 48 * s, 34 * s, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(it.x + it.w * 0.3, it.y - 22 * s, 34 * s, 24 * s, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(it.x + it.w * 0.72, it.y - 24 * s, 32 * s, 22 * s, 0, 0, TAU);
  ctx.fill();
}

function drawHouse(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x;
  const base = it.y;
  const w = it.w, h = it.h;
  // walls
  ctx.fillStyle = it.c1;
  ctx.fillRect(x, base - h * 0.72, w, h * 0.72);
  // roof
  ctx.fillStyle = it.c2;
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, base - h * 0.72);
  ctx.lineTo(x + w / 2, base - h * 1.08);
  ctx.lineTo(x + w + 14 * s, base - h * 0.72);
  ctx.closePath();
  ctx.fill();
  // chimney
  ctx.fillStyle = it.c2;
  ctx.fillRect(x + w * 0.68, base - h * 1.02, 16 * s, 40 * s);
  // windows
  const lit = it.lit;
  for (const [wx, wy] of [[0.22, 0.34], [0.6, 0.34]]) {
    ctx.fillStyle = lit ? (wx > 0.4 ? '#ffe6a8' : '#ffd98a') : it.c1 === '#e8d9bd' || it.c1 === '#efe2c8' ? '#33424e' : '#2b3a48';
    ctx.fillRect(x + w * wx, base - h * 0.62, w * 0.16, h * 0.2);
  }
  // door
  ctx.fillStyle = '#4a3428';
  ctx.fillRect(x + w * 0.44, base - h * 0.44, w * 0.14, h * 0.44);
}

function drawFence(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y, w = it.w, h = it.h;
  const posts = 7;
  const postW = 18 * s;
  for (let i = 0; i < posts; i += 1) {
    const px = x + (i / (posts - 1)) * w;
    ctx.fillStyle = i % 2 ? it.c1 : '#9c8060';
    ctx.fillRect(px - postW / 2, base - h, postW, h);
  }
  ctx.fillStyle = it.c1;
  ctx.fillRect(x, base - h * 0.72, w, 16 * s);
  ctx.fillRect(x, base - h * 0.4, w, 14 * s);
  if (it.pier) {
    // planks: a pier reads as a long deck with gaps
    ctx.fillStyle = '#8a7355';
    for (let i = 0; i < 14; i += 1) {
      ctx.fillRect(x + (i / 14) * w, base - 70 * s, w / 14 - 4, 70 * s);
    }
  }
}

function drawBoat(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y, w = it.w;
  // hull
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.moveTo(x, base - 34 * s);
  ctx.quadraticCurveTo(x + w / 2, base - 74 * s, x + w, base - 34 * s);
  ctx.lineTo(x + w - 20 * s, base - 14 * s);
  ctx.lineTo(x + 20 * s, base - 14 * s);
  ctx.closePath();
  ctx.fill();
  // sail
  ctx.fillStyle = it.c2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, base - 34 * s);
  ctx.lineTo(x + w * 0.5, base - 150 * s);
  ctx.lineTo(x + w * 0.78, base - 34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x + w * 0.52, base - 140 * s, (w * 0.24) * 0.8, 8 * s);
}

function drawBench(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y, w = it.w;
  ctx.fillStyle = it.c1;
  ctx.fillRect(x, base - 40 * s, w, 18 * s);
  ctx.fillRect(x + 14 * s, base - 76 * s, 16 * s, 40 * s);
  ctx.fillRect(x + w - 30 * s, base - 76 * s, 16 * s, 40 * s);
  ctx.fillStyle = '#4a3428';
  ctx.fillRect(x + 20 * s, base - 14 * s, w - 40 * s, 14 * s);
}

function drawFlower(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x + it.w / 2, base = it.y;
  ctx.strokeStyle = it.c2;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, base - 44 * s);
  ctx.stroke();
  ctx.fillStyle = it.c1;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 9 * s, base - 44 * s + Math.sin(a) * 9 * s, 8 * s, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(x, base - 44 * s, 6 * s, 0, TAU);
  ctx.fill();
}

function drawBarrel(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y;
  ctx.fillStyle = it.c1;
  roundRect(ctx, x, base - 64 * s, it.w, 64 * s, 12 * s);
  ctx.fill();
  ctx.strokeStyle = it.c2;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x + 6 * s, base - 50 * s);
  ctx.lineTo(x + it.w - 6 * s, base - 50 * s);
  ctx.moveTo(x + 6 * s, base - 18 * s);
  ctx.lineTo(x + it.w - 6 * s, base - 18 * s);
  ctx.stroke();
}

function drawBird(ctx, it) {
  const s = it.s ?? 1;
  ctx.strokeStyle = it.c1;
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  const x = it.x + it.w / 2, y = it.y + it.h / 2;
  const span = it.w * 0.5;
  ctx.beginPath();
  ctx.moveTo(x - span, y);
  ctx.quadraticCurveTo(x - span * 0.45, y - it.h * 0.7, x, y - it.h * 0.1);
  ctx.quadraticCurveTo(x + span * 0.45, y - it.h * 0.7, x + span, y);
  ctx.stroke();
}

function drawWindmill(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y, w = it.w;
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + w * 0.2, base - it.h * 0.55);
  ctx.lineTo(x + w * 0.8, base - it.h * 0.55);
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = it.c2;
  ctx.fillRect(x + w * 0.42, base - it.h * 0.8, w * 0.16, it.h * 0.3);
  // blades
  ctx.save();
  ctx.translate(x + w * 0.5, base - it.h * 0.8);
  ctx.rotate(0.4);
  ctx.strokeStyle = it.c2;
  ctx.lineWidth = 12 * s;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -120 * s);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = it.c2;
  ctx.beginPath();
  ctx.arc(x + w * 0.5, base - it.h * 0.8, 14 * s, 0, TAU);
  ctx.fill();
}

function drawLighthouse(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y, w = it.w;
  ctx.fillStyle = it.c1;
  ctx.fillRect(x + w * 0.2, base - it.h, w * 0.6, it.h);
  ctx.fillStyle = it.c2;
  ctx.fillRect(x + w * 0.2, base - it.h * 0.82, w * 0.6, it.h * 0.18);
  ctx.fillRect(x + w * 0.2, base - it.h * 0.55, w * 0.6, it.h * 0.18);
  // lamp
  const halo = ctx.createRadialGradient(x + w * 0.5, base - it.h * 0.9, 4, x + w * 0.5, base - it.h * 0.9, 90 * s);
  halo.addColorStop(0, 'rgba(255,207,107,0.9)');
  halo.addColorStop(1, 'rgba(255,207,107,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 80 * s, base - it.h - 160 * s, w + 160 * s, it.h + 320 * s);
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, base - it.h * 0.9, 12 * s, 0, TAU);
  ctx.fill();
  // stripes
  ctx.fillStyle = 'rgba(242,233,216,0.9)';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(x + w * 0.2, base - it.h + (i * it.h) / 4, w * 0.6, it.h * 0.09);
}

function drawFlag(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y;
  ctx.fillStyle = it.c2;
  ctx.fillRect(x + 30 * s, base - it.h, 14 * s, it.h);
  ctx.fillStyle = it.c1;
  ctx.beginPath();
  ctx.moveTo(x + 44 * s, base - it.h + 10 * s);
  ctx.lineTo(x + 44 * s + 90 * s, base - it.h + 40 * s);
  ctx.lineTo(x + 44 * s, base - it.h + 70 * s);
  ctx.closePath();
  ctx.fill();
}

function drawSign(ctx, it) {
  const s = it.s ?? 1;
  const x = it.x, base = it.y;
  ctx.fillStyle = it.c2;
  ctx.fillRect(x + it.w / 2 - 8 * s, base - it.h, 16 * s, it.h);
  ctx.fillStyle = it.c1;
  roundRect(ctx, x, base - it.h * 0.62, it.w, it.h * 0.42, 10 * s);
  ctx.fill();
  ctx.fillStyle = '#2b3440';
  ctx.font = `bold ${34 * s}px ${'"Trebuchet MS", sans-serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(it.text ?? 'BANK', x + it.w / 2, base - it.h * 0.4);
}

const DRAWERS = {
  sun: drawSun, cloud: drawCloud, mountain: drawMountain, hill: drawHill,
  tree: drawTree, bush: drawBush, house: drawHouse, fence: drawFence, boat: drawBoat,
  bench: drawBench, flower: drawFlower, barrel: drawBarrel, bird: drawBird,
  windmill: drawWindmill, lighthouse: drawLighthouse, flag: drawFlag, sign: drawSign,
};

export function drawScene(ctx, items, theme, t) {
  drawBackground(ctx, theme, t);
  for (const it of items) {
    const draw = DRAWERS[it.type];
    if (!draw) continue;
    draw(ctx, it);
  }
}

export { roundRect, clipPanel, FIELD };