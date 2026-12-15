// The game itself: state, timing, input and the loop. The painter draws; this module decides.

import { FIELD, STEP, MAX_FRAME, BEST_KEY, LEVEL_KEY, LAYOUT } from './config.js';
import { buildLevel } from './scenes.js';
import { HIT, SCREEN, formatTime, panelAt, toScene, draw } from './render.js';
import { createAudio } from './audio.js';

function bestStore() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function saveBest(values) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(values));
  } catch {
    // a private mode without storage still plays
  }
}

export function createGame(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const audio = createAudio();
  const preset = opts.preset ?? null;
  const seed = Number(opts.seed) || 1;

  const state = {
    screen: SCREEN.TITLE,
    levelIndex: 0,
    themeIndex: 0,
    levelLabel: '',
    base: [],
    target: [],
    edits: [],
    count: 0,
    found: new Set(),
    misses: 0,
    timeLeft: 0,
    elapsed: 0,
    score: 0,
    best: 0,
    result: 'cleared',
    last: 0,
    acc: 0,
  };
  const bests = bestStore();

  function build(levelIndex, timeOverride) {
    const themeIndex = Math.min(2, Math.max(0, levelIndex));
    const level = buildLevel(themeIndex, levelIndex, seed);
    const seconds = [70, 80, 90][levelIndex] ?? 70;
    state.levelIndex = levelIndex;
    state.themeIndex = themeIndex;
    state.base = level.base;
    state.target = level.target;
    state.edits = level.edits;
    state.count = level.count;
    state.found = new Set();
    state.misses = 0;
    state.elapsed = 0;
    state.score = 0;
    state.result = 'cleared';
    state.timeLeft = timeOverride ?? seconds;
    state.levelLabel = ['Riverside at Dusk', 'Orchard in the Morning', 'Harbor Evening'][levelIndex] ?? 'Level';
    state.best = Number(bests[levelIndex] ?? 0);
    return level;
  }

  function start(levelIndex) {
    audio.unlock();
    build(levelIndex ?? state.levelIndex ?? 0);
    state.screen = SCREEN.PLAY;
    state.last = performance.now();
    state.acc = 0;
  }

  function finish(result) {
    state.result = result;
    state.screen = SCREEN.RESULTS;
    const left = Math.max(0, state.timeLeft);
    state.score = Math.max(0, Math.round(state.count * 500 + left * 20 - state.misses * 150));
    if (result === 'cleared' && state.score > state.best) {
      state.best = state.score;
      bests[state.levelIndex] = state.score;
      saveBest(bests);
    }
    audio.win();
  }

  function hint() {
    const unfound = state.edits.filter((edit) => !state.found.has(edit.id));
    if (!unfound.length) return;
    const pick = unfound[Math.floor(Math.random() * unfound.length)];
    state.found.add(pick.id);
    state.timeLeft = Math.max(0, state.timeLeft - 10);
    audio.hint();
  }

  function click(x, y) {
    audio.unlock();
    if (state.screen === SCREEN.TITLE) {
      if (inside(HIT.play, x, y)) return start(state.levelIndex);
      if (inside(HIT.how, x, y)) state.screen = SCREEN.HELP;
      return;
    }
    if (state.screen === SCREEN.HELP) {
      if (inside(HIT.close, x, y)) state.screen = SCREEN.TITLE;
      return;
    }
    if (state.screen === SCREEN.PAUSED) {
      if (inside(HIT.resume, x, y)) {
        state.screen = SCREEN.PLAY;
        state.last = performance.now();
        state.acc = 0;
      } else if (inside(HIT.menu2, x, y)) {
        state.screen = SCREEN.TITLE;
      }
      return;
    }
    if (state.screen === SCREEN.RESULTS) {
      if (inside(HIT.again, x, y)) return start(state.levelIndex);
      if (inside(HIT.menu2, x, y)) state.screen = SCREEN.TITLE;
      return;
    }
    if (state.screen !== SCREEN.PLAY) return;

    if (inside(HIT.hint, x, y)) return hint();
    if (inside(HIT.restart, x, y)) return start(state.levelIndex);
    if (inside(HIT.menu, x, y)) {
      state.screen = SCREEN.PAUSED;
      return;
    }

    const hit = toScene(x, y);
    if (!hit) return;
    const edit = state.edits.find((candidate) =>
      candidate.hits.some((h) => Math.hypot(h.x - hit.sx, h.y - hit.sy) <= h.r));
    if (!edit) {
      state.misses += 1;
      state.timeLeft = Math.max(0, state.timeLeft - 2);
      audio.miss();
      return;
    }
    if (state.found.has(edit.id)) return;
    state.found.add(edit.id);
    audio.find();
    if (state.found.size >= state.count) finish('cleared');
  }

  function inside(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function canvasSize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  function applyTransform() {
    const { w, h, dpr } = canvasSize();
    const s = Math.min(w / FIELD.width, h / FIELD.height);
    const ox = (w - FIELD.width * s) / 2;
    const oy = (h - FIELD.height * s) / 2;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
  }

  function frame(now) {
    if (!state.last) state.last = now;
    const dt = Math.min(MAX_FRAME, Math.max(0, (now - state.last) / 1000));
    state.last = now;
    if (state.screen === SCREEN.PLAY) {
      state.acc += dt;
      let guard = 0;
      while (state.acc >= STEP && guard < 8) {
        state.acc -= STEP;
        state.elapsed += STEP;
        state.timeLeft = Math.max(0, state.timeLeft - STEP);
        if (state.timeLeft <= 0) {
          finish('time');
          break;
        }
        guard += 1;
      }
      if (state.screen === SCREEN.PLAY && state.timeLeft <= 5 && Math.ceil(state.timeLeft) !== Math.ceil(state.timeLeft + STEP)) {
        audio.tick();
      }
    }
    applyTransform();
    draw(ctx, state, now / 1000);
    requestAnimationFrame(frame);
  }

  // Headless and hidden tabs do not always run animation frames: keep one frame a second
  // going while the page is visible so the canvas never holds a stale picture.
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    applyTransform();
    draw(ctx, state, performance.now() / 1000);
  }, 1000);

  window.addEventListener('resize', applyTransform);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.screen === SCREEN.PLAY) state.screen = SCREEN.PAUSED;
      else if (state.screen === SCREEN.PAUSED) state.screen = SCREEN.PLAY;
      else if (state.screen === SCREEN.RESULTS) state.screen = SCREEN.TITLE;
    }
    if (event.key === 'Enter' && (state.screen === SCREEN.TITLE || state.screen === SCREEN.RESULTS)) {
      start(state.levelIndex);
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (FIELD.width / rect.width);
    const y = (event.clientY - rect.top) * (FIELD.height / rect.height);
    click(x, y);
  });

  // A preset (screenshots, tests) paints a finished moment without playing.
  if (preset?.screen === 'results') {
    build(preset.levelIndex ?? 0, preset.timeLeft ?? 3);
    state.found = new Set((preset.foundIds ?? []).map((id) => Number(id)));
    state.misses = preset.misses ?? 0;
    state.elapsed = preset.elapsed ?? 0;
    state.result = preset.result ?? 'cleared';
    state.score = Math.round(state.count * 500 + Math.max(0, state.timeLeft) * 20 - state.misses * 150);
    state.best = preset.bestForLevel ?? 0;
    state.screen = SCREEN.RESULTS;
  } else if (preset?.screen === 'play') {
    build(preset.levelIndex ?? 0, preset.timeLeft ?? 60);
    state.found = new Set((preset.foundIds ?? []).map((id) => Number(id)));
    state.misses = preset.misses ?? 0;
    state.timeLeft = preset.timeLeft ?? 60;
    state.screen = SCREEN.PLAY;
  } else if (preset?.screen === 'title') {
    state.levelIndex = preset.levelIndex ?? 0;
    build(state.levelIndex, 60);
    state.best = preset.bestForLevel ?? 0;
    state.screen = SCREEN.TITLE;
  } else {
    build(0, 60);
  }

  applyTransform();
  draw(ctx, state, performance.now() / 1000);
  requestAnimationFrame(frame);

  return { state, start, restart: () => start(state.levelIndex), hint, finish };
}