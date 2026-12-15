// The game itself: screens, the level's differences, the timer, input and the loop.
// Nothing here draws; it owns state and calls render.draw, so the same rules back the
// screenshots and the play.
import { BEST_KEY, FIELD, LEVEL_KEY, MAX_FRAME, STEP } from './config.js';
import { buildLevel } from './scenes.js';
import { draw, hitTest, panelAt, toScene } from './render.js';
import { createAudio } from './audio.js';

const MISS_TIME_PENALTY = 2;
const HINT_TIME_PENALTY = 10;

function readBest() {
  try { return Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function writeBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage off: best lasts this visit */ }
}
function readLevel() {
  try { return Number.parseInt(localStorage.getItem(LEVEL_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function writeLevel(v) {
  try { localStorage.setItem(LEVEL_KEY, String(v)); } catch { /* ignore */ }
}

/** Is this object of `side` one of the level's differences? */
function isDifference(level, side, item) {
  const base = level.base.find((it) => it.id === item.id);
  const target = level.target.find((it) => it.id === item.id);
  if (side === 'left') {
    if (!target) return true; // removed in the changed picture
    return target.x !== base.x || target.y !== base.y || target.c1 !== base.c1;
  }
  if (!base) return true; // added in the changed picture
  return base.x !== item.x || base.y !== item.y || base.c1 !== item.c1;
}

function itemAt(level, side, sx, sy) {
  const list = side === 'left' ? level.base : level.target;
  for (const it of list) {
    if (sx >= it.x && sx <= it.x + it.w && sy >= it.y && sy <= it.y + it.h) return it;
  }
  return null;
}

/** The ids a level's differences have (used to stage screenshots). */
export function differenceIds(level) {
  return level.edits.map((e) => (e.op === 'add' ? e.item.id : e.id));
}

export function createGame(canvas, { seed = 1, preset = null } = {}) {
  const audio = createAudio();
  const ctx = canvas.getContext('2d');

  const state = {
    screen: 'title',
    levelIndex: 0,
    level: null,
    found: new Set(),
    misses: 0,
    timeLeft: 0,
    elapsed: 0,
    result: null,
    best: readBest(),
    bestForLevel: 0,
    t: 0,
  };

  function loadLevel(index) {
    state.levelIndex = index;
    state.level = buildLevel(0, index, seed);
    state.found = new Set();
    state.misses = 0;
    state.timeLeft = state.level.seconds;
    state.elapsed = 0;
    state.result = null;
    writeLevel(index);
  }

  function startLevel(index) {
    loadLevel(index);
    state.screen = 'play';
    audio.start();
  }

  function clearLevel() {
    state.result = 'cleared';
    state.screen = 'results';
    const score = state.found.size * 1000 + Math.round(state.timeLeft) * 10;
    if (score > state.best) {
      state.best = score;
      writeBest(score);
    }
    state.bestForLevel = Math.max(state.bestForLevel, score);
    audio.win();
  }

  function timeUp() {
    state.result = 'time';
    state.screen = 'results';
  }

  function mark(side, sx, sy) {
    const item = itemAt(state.level, side, sx, sy);
    if (!item) return false;
    if (!isDifference(state.level, side, item)) {
      state.misses += 1;
      state.timeLeft = Math.max(0, state.timeLeft - MISS_TIME_PENALTY);
      audio.miss();
      return false;
    }
    if (state.found.has(item.id)) return false;
    state.found.add(item.id);
    audio.find();
    if (state.found.size >= state.level.count) clearLevel();
    return true;
  }

  function hint() {
    if (state.screen !== 'play') return;
    if (state.timeLeft <= HINT_TIME_PENALTY + 5) return;
    const open = differenceIds(state.level).filter((id) => !state.found.has(id));
    if (open.length === 0) return;
    state.found.add(open[Math.floor(Math.random() * open.length)]);
    state.timeLeft = Math.max(0, state.timeLeft - HINT_TIME_PENALTY);
    audio.hint();
    if (state.found.size >= state.level.count) clearLevel();
  }

  function toLocal(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (FIELD.width / rect.width),
      y: (ev.clientY - rect.top) * (FIELD.height / rect.height),
    };
  }

  function onClick(ev) {
    const p = toLocal(ev);
    const id = hitTest(p.x, p.y);
    if (state.screen === 'title') {
      if (id === 'play') startLevel(readLevel());
      else if (id === 'how') state.screen = 'help';
      return;
    }
    if (state.screen === 'help') {
      if (id === 'close') state.screen = 'title';
      return;
    }
    if (state.screen === 'paused') {
      if (id === 'resume') state.screen = 'play';
      else if (id === 'restartPaused') startLevel(state.levelIndex);
      else if (id === 'menuPaused') state.screen = 'title';
      return;
    }
    if (state.screen === 'results') {
      const isFinal = state.levelIndex >= 2 && state.result === 'cleared';
      if (id === (isFinal ? 'finalAgain' : 'again')) {
        startLevel(isFinal ? 0 : state.levelIndex + 1);
      } else if (id === (isFinal ? 'finalMenu' : 'again2')) state.screen = 'title';
      return;
    }
    if (state.screen !== 'play') return;
    if (id === 'menu') { state.screen = 'paused'; return; }
    if (id === 'restart') { startLevel(state.levelIndex); return; }
    if (id === 'hint') { hint(); return; }
    const side = panelAt(p.x, p.y);
    if (!side) return;
    const scene = toScene(p.x, p.y, side);
    mark(side, scene.x, scene.y);
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'KeyH' && state.screen === 'play') { hint(); ev.preventDefault(); }
    else if (ev.code === 'KeyR' && state.screen === 'play') startLevel(state.levelIndex);
    else if (ev.code === 'Escape' && state.screen === 'play') state.screen = 'paused';
    else if (ev.code === 'Escape' && state.screen === 'paused') state.screen = 'play';
    else if ((ev.code === 'Space' || ev.code === 'Enter') && state.screen === 'title') startLevel(readLevel());
  });

  // the canvas fills the window, letterboxing the fixed 1280x720 field
  let lastW = 0, lastH = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    if (w === lastW && h === lastH && canvas.width === Math.round(w * dpr)) return;
    lastW = w; lastH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
  function applyTransform() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    const s = Math.min(w / FIELD.width, h / FIELD.height);
    const ox = (w - FIELD.width * s) / 2;
    const oy = (h - FIELD.height * s) / 2;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr);
  }
  window.addEventListener('resize', () => { resize(); applyTransform(); draw(ctx, state, state.t); });
  // Headless and hidden tabs do not always run animation frames: keep one frame a second
  // going while the page is visible, so the canvas is never left stale.
  setInterval(() => { if (document.visibilityState === 'visible') render(); }, 1000);
  window.addEventListener('load', () => { resize(); applyTransform(); draw(ctx, state, state.t); });

  // fixed-step simulation: the timer advances in 1/60 s steps whatever the frame rate
  let last = performance.now();
  let acc = 0;
  function render() {
    resize();
    applyTransform();
    draw(ctx, state, state.t);
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    state.t = now / 1000;
    if (state.screen === 'play') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        acc -= STEP;
        state.timeLeft = Math.max(0, state.timeLeft - STEP);
        state.elapsed += STEP;
        if (state.timeLeft <= 0) { timeUp(); break; }
        guard += 1;
      }
    }
    render();
    requestAnimationFrame(frame);
  }
  // one painted frame immediately: a screenshot or a tab restore does not wait for a tick
  render();

  // a preset stages a real level with real differences already found, for screenshots
  function applyPreset(preset) {
    loadLevel(preset.levelIndex ?? 0);
    if (preset.foundIds) {
      const valid = new Set(differenceIds(state.level));
      for (const id of preset.foundIds) if (valid.has(id)) state.found.add(id);
    }
    if (preset.misses != null) state.misses = preset.misses;
    if (preset.timeLeft != null) state.timeLeft = preset.timeLeft;
    if (preset.elapsed != null) state.elapsed = preset.elapsed;
    if (preset.screen === 'title') state.screen = 'title';
    else if (preset.screen === 'results') {
      state.result = preset.result ?? 'cleared';
      state.screen = 'results';
      if (preset.bestForLevel != null) state.bestForLevel = preset.bestForLevel;
    } else if (preset.screen === 'paused') {
      state.screen = 'paused';
    } else {
      state.screen = 'play';
    }
  }

  if (preset) applyPreset(preset);
  else loadLevel(readLevel());

  // first pointer press unlocks the audio context (browsers require a gesture)
  const unlock = () => audio.unlock();
  canvas.addEventListener('pointerdown', unlock, { once: true });

  requestAnimationFrame(frame);

  return { state, startLevel, hint, mark };
}