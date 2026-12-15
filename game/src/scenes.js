// Scenes: one deterministic picture per level, and the differences between the two pictures.
// Both panels draw the same object list; the target differs only where an edit was applied,
// so a difference exists exactly where the level says it does.

import { THEMES } from './config.js';

/** A small seeded generator, so a level is the same every time it is built. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROUND = 560; // where the land meets the water
const EDITABLE = new Set(['tree', 'treeLight', 'house', 'boat', 'fence', 'lamp', 'bench', 'painting']);

function baseScene(random) {
  const items = [];
  const tree = (x, s, kind) => ({ type: kind || (random() < 0.5 ? 'tree' : 'treeLight'), x, y: GROUND, s });
  items.push(tree(190, 1.05));
  items.push(tree(330, 0.85, 'treeLight'));
  items.push(tree(1010, 1.15));
  items.push(tree(1130, 0.9));
  items.push({ type: 'house', x: 430, y: GROUND, w: 150, h: 110, wall: 'wall', lit: true });
  items.push({ type: 'house', x: 880, y: GROUND + 10, w: 170, h: 120, wall: 'wall2', lit: false });
  items.push({ type: 'boat', x: 700, y: 640, s: 1 });
  items.push({ type: 'fence', x: 250, y: 660, w: 240, h: 44 });
  items.push({ type: 'lamp', x: 1120, y: 620, h: 130 });
  items.push({ type: 'bench', x: 600, y: 672, w: 150 });
  items.push({ type: 'painting', x: 330, y: 596, w: 96, h: 120 });
  return items;
}

/** The clickable area of one object, in scene coordinates. */
function hitFor(obj) {
  switch (obj.type) {
    case 'tree':
    case 'treeLight':
      return { x: obj.x, y: GROUND - 55 * obj.s, r: 52 * obj.s };
    case 'house':
      return { x: obj.x, y: GROUND - obj.h * 0.55, r: Math.max(obj.w, obj.h) * 0.8 };
    case 'boat':
      return { x: obj.x, y: obj.y, r: 78 * obj.s };
    case 'fence':
      return { x: obj.x + obj.w / 2, y: obj.y + 10, r: obj.w * 0.62 };
    case 'lamp':
      return { x: obj.x, y: obj.y - obj.h / 2, r: 46 };
    case 'bench':
      return { x: obj.x + obj.w / 2, y: obj.y - 10, r: obj.w * 0.62 };
    case 'painting':
      return { x: obj.x + obj.w / 2, y: obj.y + obj.h / 2, r: Math.max(obj.w, obj.h) * 0.85 };
    default:
      return { x: obj.x, y: obj.y, r: 40 };
  }
}

function clone(obj) {
  return { ...obj };
}

/** The differences for one level: count edits over distinct objects, plus at most one addition. */
export function buildLevel(themeIndex, levelIndex, seed) {
  const random = createRandom((Number(seed) || 1) * 7919 + themeIndex * 131 + levelIndex * 17);
  const base = baseScene(random);
  const level = THEMES[themeIndex]?.levels[levelIndex] ?? THEMES[0].levels[0];
  const count = level.count;

  const candidates = base
    .map((obj, index) => ({ obj, index }))
    .filter((entry) => EDITABLE.has(entry.obj.type));
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const chosen = candidates.slice(0, Math.min(count, candidates.length));
  const edits = [];
  const moved = new Map();

  chosen.forEach((entry, position) => {
    const { obj, index } = entry;
    const roll = random();
    let op = 'move';
    if (roll < 0.18) op = 'remove';
    else if (roll > 0.9 && obj.type === 'house') op = 'paint';
    else if (roll > 0.8 && position === chosen.length - 1) op = 'add';

    if (op === 'add') {
      const additions = [
        { type: 'tree', x: 520, y: GROUND, s: 0.95 },
        { type: 'lamp', x: 240, y: 600, h: 120 },
        { type: 'bench', x: 980, y: 676, w: 130 },
        { type: 'boat', x: 900, y: 646, s: 0.9 },
      ];
      const added = additions[Math.floor(random() * additions.length)];
      const copy = clone(added);
      edits.push({ id: position, op: 'add', index: -1, hits: [hitFor(copy)] });
      return;
    }

    if (op === 'remove') {
      edits.push({ id: position, op: 'remove', index, hits: [hitFor(obj)] });
      return;
    }

    if (op === 'paint' && obj.type === 'house') {
      const painted = clone(obj);
      painted.wall = obj.wall === 'wall' ? 'wall2' : 'wall';
      moved.set(index, painted);
      edits.push({ id: position, op: 'paint', index, hits: [hitFor(painted)] });
      return;
    }

    const dx = Math.round((random() * 2 - 1) * 90);
    const dy = random() < 0.35 ? Math.round((random() * 2 - 1) * 40) : 0;
    const movedObj = clone(obj);
    movedObj.x = Math.min(1180, Math.max(120, obj.x + dx));
    movedObj.y = Math.min(700, Math.max(120, obj.y + dy));
    moved.set(index, movedObj);
    edits.push({
      id: position,
      op: 'move',
      index,
      hits: [hitFor(obj), hitFor(movedObj)],
    });
  });

  const target = base.map((obj, index) => moved.get(index) ?? obj);
  return { base, target, edits, count: edits.length };
}