// Scenes: each level is a list of drawn objects plus the edits that make the second picture
// differ. The base list is drawn on the left panel, the edited list on the right, so the two
// pictures are identical except for the differences by construction. Nothing here draws; it
// only builds plain data (type, position, size, colours) and a seeded random.
import { THEMES } from './config.js';

/** mulberry32: the same seed gives the same scene, so screenshots are repeatable. */
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const chance = (rng, p) => rng() < p;

const C = {
  river: {
    sun: '#ffd9a0', mountainFar: '#2b4660', mountainNear: '#1d3550',
    treeDark: '#173d2e', treeLight: '#24573f', trunk: '#4a3428',
    wall: '#e8d9bd', wall2: '#cfc0a8', roof: '#b4563f', windowLit: '#ffd27a', windowDark: '#2b3a48',
    boat: '#c96f4a', sail: '#f2e6d0', fence: '#8a6f52', bench: '#7a5b3e',
    lamp: '#ffd9a0', flower: ['#e76f8a', '#f2d0a4', '#b98ad6'],
  },
  orchard: {
    sun: '#fff0b8', mountainFar: '#7fa9c9', mountainNear: '#5d8fae',
    treeDark: '#2b5d36', treeLight: '#3f7d45', trunk: '#5b4130',
    wall: '#efe2c8', wall2: '#e2d3b6', roof: '#9c5b45', windowLit: '#ffd98a', windowDark: '#33424e',
    boat: '#b5653f', sail: '#f6ecd8', fence: '#9a7b58', bench: '#82633f',
    lamp: '#ffe6a3', flower: ['#e76f8a', '#f2d0a4', '#b98ad6', '#ffffff'],
  },
  harbor: {
    sun: '#ffd9b0', mountainFar: '#2b3f5c', mountainNear: '#1d2b42',
    treeDark: '#1b3b34', treeLight: '#2a5b4b', trunk: '#3f2f26',
    wall: '#d9d2c4', wall2: '#c9c2b4', roof: '#8e4b3d', windowLit: '#ffcf6b', windowDark: '#1e2a38',
    boat: '#c96f4a', sail: '#efe6d4', fence: '#7b6a55', bench: '#6b5439',
    lamp: '#ffcf6b', flower: ['#e76f8a', '#f2d0a4', '#b98ad6'],
  },
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The object vocabulary. Every item carries x,y as its top-left and a size, so a move or a
 * bounds check is a plain number.
 */
function makeItems(kind, C_, rng) {
  const items = [];
  const add = (item) => { items.push(item); return item; };
  const tree = (x, y, s = 1, dark = false) => add({
    type: 'tree', id: items.length, x, y, w: 96 * s, h: 170 * s, s,
    c1: dark ? C_.treeDark : C_.treeLight, c2: C_.trunk,
  });
  const bush = (x, y, s = 1) => add({ type: 'bush', id: items.length, x, y, w: 100 * s, h: 70 * s, s, c1: C_.treeLight, c2: C_.trunk });
  const house = (x, y, s = 1, lit = false) => add({
    type: 'house', id: items.length, x, y, w: 170 * s, h: 140 * s, s, lit,
    c1: C_.wall, c2: C_.roof, win: lit ? C_.windowLit : C_.windowDark,
  });
  const bird = (x, y, s = 1) => add({ type: 'bird', id: items.length, x, y, w: 46 * s, h: 26 * s, s, c1: '#e8eef4' });
  const flower = (x, y, s = 1) => add({
    type: 'flower', id: items.length, x, y, w: 26 * s, h: 52 * s, s,
    c1: pick(rng, C_.flower), c2: C_.trunk,
  });
  const barrel = (x, y, s = 1) => add({ type: 'barrel', id: items.length, x, y, w: 56 * s, h: 74 * s, s, c1: C_.bench, c2: '#5b4130' });
  const boat = (x, y, s = 1) => add({ type: 'boat', id: items.length, x, y, w: 180 * s, h: 90 * s, s, c1: C_.boat, c2: C_.sail });
  const bench = (x, y, s = 1) => add({ type: 'bench', id: items.length, x, y, w: 150 * s, h: 90 * s, s, c1: C_.bench, c2: '#4a3428' });
  const fence = (x, y, s = 1) => add({ type: 'fence', id: items.length, x, y, w: 320 * s, h: 150 * s, s, c1: C_.fence, c2: '#4a3428' });
  const lamp = (x, y, s = 1, on = true) => add({ type: 'lamp', id: items.length, x, y, w: 46 * s, h: 210 * s, s, on, c1: '#2b3440', c2: C_.lamp });
  const cloud = (x, y, s = 1) => add({ type: 'cloud', id: items.length, x, y, w: 200 * s, h: 90 * s, s, c1: 'rgba(255,255,255,0.85)' });
  const sun = (x, y, r = 1) => add({ type: 'sun', id: items.length, x, y, w: 96 * r, h: 96 * r, r, c1: C_.sun, c2: '#fff3d0' });
  const mountain = (x, y, w, h, c) => add({ type: 'mountain', id: items.length, x, y, w, h, c1: c, c2: c });
  const hill = (x, y, w, h, c) => add({ type: 'hill', id: items.length, x, y, w, h, c1: c, c2: c });
  const bird2 = (x, y, s = 1) => add({ type: 'bird', id: items.length, x, y, w: 52 * s, h: 30 * s, s, c1: '#f4f7fa' });
  const windmill = (x, y, s = 1) => add({ type: 'windmill', id: items.length, x, y, w: 240 * s, h: 420 * s, s, c1: '#e8d9bd', c2: '#9c5b45' });
  const lighthouse = (x, y, s = 1) => add({ type: 'lighthouse', id: items.length, x, y, w: 130 * s, h: 420 * s, s, c1: '#f2e9d8', c2: '#c96f4a' });
  const pier = (x, y, s = 1) => add({ type: 'fence', id: items.length, x, y, w: 420 * s, h: 120 * s, s, c1: '#8a7355', c2: '#4a3428', pier: true });
  const flag = (x, y, s = 1) => add({ type: 'flag', id: items.length, x, y, w: 120 * s, h: 200 * s, s, c1: '#e76f8a', c2: '#2b3440' });
  const sign = (x, y, s = 1) => add({ type: 'sign', id: items.length, x, y, w: 160 * s, h: 200 * s, s, c1: '#c9b48f', c2: '#4a3428', text: 'BANK' });
  return { add, tree, bush, house, bird, flower, barrel, boat, bench, fence, lamp, cloud, sun, mountain, hill, bird2, windmill, lighthouse, pier, flag, sign };
}

/** Riverside at dusk: a low sun, two ridgelines, water, a bridge, houses, trees, a bench. */
function riverScene(rng) {
  const K = makeItems('river', C.river, rng);
  const items = [];
  const push = (it) => { items.push(it); return it; };
  // far ridgelines are background, drawn by draw.js; the items sit in front of them.
  push(K.sun(1010, 300, 1.15));
  push(K.cloud(180, 120, 1.3));
  push(K.cloud(560, 170, 0.9));
  push(K.cloud(880, 90, 0.7));
  for (let i = 0; i < 4; i += 1) push(K.mountain(-40 + i * 340, 380, 420, 260, i % 2 ? C.river.mountainFar : C.river.mountainNear));
  // far bank with trees and houses
  for (let i = 0; i < 5; i += 1) push(K.tree(60 + i * 190, 470, 1.05 + (i % 3) * 0.12, i % 2 === 0));
  push(K.house(760, 420, 1.15, true));
  push(K.house(960, 440, 0.95, false));
  push(K.house(1080, 430, 0.8, true));
  // bridge over the water
  push(K.fence(120, 540, 1.5));
  // trees on the near bank
  push(K.tree(900, 560, 1.5, false));
  push(K.tree(1120, 580, 1.2, true));
  push(K.tree(60, 590, 1.15, false));
  // boat
  push(K.boat(620, 560, 1.25));
  // bench and flowers on the near bank
  push(K.bench(300, 600, 1.2));
  for (let i = 0; i < 7; i += 1) push(K.flower(380 + (i % 3) * 70, 610 + Math.floor(i / 3) * 40, 1.1));
  push(K.flower(1040, 650, 1.3));
  push(K.bush(1180, 620, 1.4));
  push(K.lamp(1160, 470, 1.1, true));
  // birds
  for (let i = 0; i < 4; i += 1) push(K.bird2(200 + i * 130, 220 + (i % 2) * 60, 1.1));
  return items;
}

/** Orchard in the morning: rows of trees, a windmill, a barn, a fence, clouds. */
function orchardScene(rng) {
  const K = makeItems('orchard', C.orchard, rng);
  const items = [];
  const push = (it) => { items.push(it); return it; };
  push(K.sun(240, 200, 1.25));
  push(K.cloud(700, 120, 1.4));
  push(K.cloud(980, 180, 1.0));
  push(K.cloud(420, 90, 0.8));
  for (let i = 0; i < 3; i += 1) push(K.mountain(-60 + i * 520, 430, 560, 300, i % 2 ? C.orchard.mountainFar : C.orchard.mountainNear));
  // orchard rows
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const x = 40 + col * 205 + (row % 2) * 70;
      const y = 470 + row * 70;
      if (x > 1180) continue;
      push(K.tree(x, y, 1.15 - row * 0.06, row % 2 === 1));
    }
  }
  push(K.windmill(1010, 380, 1.25));
  push(K.house(120, 520, 1.2, false));
  push(K.fence(520, 620, 1.6));
  push(K.bench(880, 640, 1.2));
  push(K.barrel(1080, 620, 1.3));
  push(K.flower(300, 660, 1.2));
  push(K.flower(700, 670, 1.1));
  for (let i = 0; i < 4; i += 1) push(K.bird2(420 + i * 150, 260 + (i % 2) * 80, 1.2));
  return items;
}

/** Harbor evening: a moon, water, a pier, boats, a lighthouse, gulls. */
function harborScene(rng) {
  const K = makeItems('harbor', C.harbor, rng);
  const items = [];
  const push = (it) => { items.push(it); return it; };
  push(K.sun(1080, 180, 1.0));
  push(K.cloud(140, 140, 1.2));
  push(K.cloud(620, 90, 0.9));
  for (let i = 0; i < 3; i += 1) push(K.mountain(-80 + i * 480, 420, 520, 300, i % 2 ? C.harbor.mountainFar : C.harbor.mountainNear));
  push(K.lighthouse(240, 300, 1.5));
  push(K.pier(420, 560, 1.6));
  push(K.boat(640, 540, 1.4));
  push(K.boat(860, 580, 1.1));
  push(K.boat(1080, 520, 0.95));
  push(K.fence(1120, 600, 1.3));
  push(K.bench(300, 640, 1.1));
  push(K.lamp(1040, 500, 1.2, true));
  for (let i = 0; i < 5; i += 1) push(K.bird2(180 + i * 190, 240 + (i % 3) * 70, 1.3));
  push(K.flower(520, 660, 1.2));
  push(K.flower(760, 670, 1.1));
  push(K.flower(980, 650, 1.2));
  return items;
}

const GENERATORS = { river: riverScene, orchard: orchardScene, harbor: harborScene };

/** The mix of differences per level: moves, removals, one repaint, and additions. */
const PLANS = {
  5: ['move', 'move', 'remove', 'paint', 'add'],
  6: ['move', 'move', 'remove', 'paint', 'add', 'add'],
  7: ['move', 'move', 'move', 'remove', 'paint', 'add', 'add'],
  8: ['move', 'move', 'move', 'remove', 'remove', 'paint', 'add', 'add'],
  9: ['move', 'move', 'move', 'move', 'remove', 'remove', 'paint', 'add', 'add'],
  10: ['move', 'move', 'move', 'move', 'move', 'remove', 'remove', 'paint', 'add', 'add'],
};

/**
 * Build one level: the base objects, then one edit per planned difference over distinct
 * objects, every move kept inside the field and every addition clear of the rest.
 * Returns { base, target, edits, count }.
 */
export function buildLevel(themeIndex, levelIndex, seed) {
  const theme = THEMES[themeIndex];
  const level = theme.levels[levelIndex];
  const rng = createRandom((themeIndex + 1) * 7919 + (levelIndex + 1) * 104729 + (seed % 100000) * 31 + 7);
  const base = GENERATORS[theme.id](rng);
  const plan = PLANS[level.count] ?? [];
  const inside = (it) => it.x >= 60 && it.y >= 40 && it.x + it.w <= 1220 && it.y + it.h <= 700;
  const overlaps = (it) => base.some((other) =>
    it.x < other.x + other.w + 12 && it.x + it.w + 12 > other.x &&
    it.y < other.y + other.h + 12 && it.y + it.h + 12 > other.y);

  // a deterministic shuffle of the big, visible objects
  const pool = base.filter((it) => inside(it) && it.w + it.h > 220);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let cursor = 0;
  const taken = new Set();
  const nextBig = () => {
    while (cursor < pool.length && taken.has(pool[cursor].id)) cursor += 1;
    if (cursor >= pool.length) return null;
    const it = pool[cursor];
    taken.add(it.id);
    cursor += 1;
    return it;
  };

  const edits = [];
  let nextId = base.length;
  const makeMove = (it) => ({
    op: 'move',
    id: it.id,
    dx: Math.round((rng() * 2 - 1) * level.move),
    dy: Math.round((rng() * 2 - 1) * level.move * 0.7),
    maxX: 1220 - it.w,
    maxY: 700 - it.h,
  });
  const makeAdd = () => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const kind = rng();
      const x = 90 + Math.floor(rng() * 1040);
      const y = 430 + Math.floor(rng() * 230);
      const s = 1;
      let it;
      if (kind < 0.30) it = { type: 'bird', id: nextId, x, y, w: 52 * s, h: 30 * s, s, c1: '#f4f7fa' };
      else if (kind < 0.55) it = { type: 'flower', id: nextId, x, y, w: 26 * s, h: 52 * s, s, c1: pick(rng, C[theme.id].flower), c2: C[theme.id].trunk };
      else if (kind < 0.75) it = { type: 'barrel', id: nextId, x, y, w: 56 * s, h: 74 * s, s, c1: C[theme.id].bench, c2: '#5b4130' };
      else if (kind < 0.92) it = { type: 'boat', id: nextId, x, y, w: 180 * s, h: 90 * s, s, c1: C[theme.id].boat, c2: C[theme.id].sail };
      else it = { type: 'bush', id: nextId, x, y, w: 100 * s, h: 70 * s, s, c1: C[theme.id].treeLight, c2: C[theme.id].trunk };
      if (inside(it) && !overlaps(it)) { nextId += 1; return { op: 'add', item: it }; }
    }
    return null;
  };

  for (const op of plan) {
    if (op === 'add') {
      const edit = makeAdd();
      if (edit) { edits.push(edit); continue; }
      // no room for an extra object: the level still needs its full set of differences
      const fallback = nextBig();
      if (fallback) edits.push(makeMove(fallback));
      continue;
    }
    if (op === 'paint') {
      const house = pool.slice(cursor).find((it) => !taken.has(it.id) && it.type === 'house');
      if (house) {
        taken.add(house.id);
        edits.push({ op: 'paint', id: house.id, c1: C[theme.id].wall2 });
        continue;
      }
    }
    const it = nextBig();
    if (!it) continue;
    edits.push(op === 'remove' ? { op: 'remove', id: it.id } : makeMove(it));
  }

  const target = base
    .filter((it) => !edits.some((e) => e.op === 'remove' && e.id === it.id))
    .map((it) => {
      const edit = edits.find((e) => e.op !== 'add' && e.id === it.id);
      if (!edit) return it;
      if (edit.op === 'move') {
        return { ...it, x: clamp(it.x + edit.dx, 60, edit.maxX), y: clamp(it.y + edit.dy, 40, edit.maxY) };
      }
      if (edit.op === 'paint') return { ...it, c1: edit.c1 };
      return it;
    })
    .concat(edits.filter((e) => e.op === 'add').map((e) => e.item));

  return { theme, themeIndex, levelIndex, label: level.label, count: edits.length, seconds: level.seconds, move: level.move, base, target, edits };
}

/** A coarse bounding box, for overlap and "not off screen" checks. */
export function bounds(it) {
  return { x: it.x, y: it.y, w: it.w, h: it.h };
}

/** The differences the judge's own eyes should find: one line each, for the dossier. */
export function describeEdits(level) {
  return level.edits.map((e) => {
    if (e.op === 'add') return `added a ${e.item.type} near (${e.item.x}, ${e.item.y})`;
    const it = level.base.find((b) => b.id === e.id);
    if (!it) return e.op;
    if (e.op === 'move') return `moved the ${it.type} ${e.dx}px horizontally and ${e.dy}px vertically`;
    if (e.op === 'remove') return `removed the ${it.type}`;
    return `recoloured the ${it.type}`;
  });
}