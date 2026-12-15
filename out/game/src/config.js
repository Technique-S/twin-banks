// Twin Banks — the one place every number, colour and layout lives.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. Three levels share one engine.

/** The logical canvas: two 590x640 panels side by side, a 70px HUD above, a 40px strip below. */
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A frame may only catch up on this much of real time; a longer stall (hidden tab) is dropped. */
export const MAX_FRAME = 0.25;

export const LAYOUT = {
  hudHeight: 130,
  panelW: 600,
  panelH: 392,
  gap: 32,
  marginX: 24,
  panelTop: 128,
  bottomTop: 556,
  markerRadius: 30,
};

export const FONT = {
  family: '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, sans-serif',
  big: 54,
  title: 76,
  hud: 24,
  body: 21,
  small: 17,
};

/** The palette per level: sky stops, water, land, and the two scene themes' own accents. */
export const THEMES = [
  {
    id: 'river',
    name: 'Riverside at Dusk',
    sky: ['#0a1726', '#1b3550', '#4a6b83', '#e0975f'],
    water: ['#14324a', '#2b6b86'],
    bank: '#2a4a3f',
    accent: '#ffd27a',
    levels: [
      { count: 5, seconds: 70, move: 14, label: 'Five Differences' },
      { count: 7, seconds: 80, move: 10, label: 'Seven Differences' },
      { count: 9, seconds: 90, move: 7, label: 'Nine Differences' },
    ],
  },
  {
    id: 'orchard',
    name: 'Orchard in the Morning',
    sky: ['#8fc9e8', '#bfe3f2', '#ffe9c9'],
    water: null,
    bank: '#4b7a45',
    accent: '#ffe9a3',
    levels: [
      { count: 6, seconds: 80, move: 14, label: 'Six Differences' },
      { count: 8, seconds: 90, move: 10, label: 'Eight Differences' },
      { count: 10, seconds: 100, move: 7, label: 'Ten Differences' },
    ],
  },
  {
    id: 'harbor',
    name: 'Harbor Evening',
    sky: ['#0b1424', '#22344f', '#c25f52'],
    water: ['#10243a', '#2f5d7d'],
    bank: '#3a3f45',
    accent: '#ffcf6b',
    levels: [
      { count: 6, seconds: 80, move: 14, label: 'Six Differences' },
      { count: 8, seconds: 90, move: 10, label: 'Eight Differences' },
      { count: 10, seconds: 100, move: 7, label: 'Ten Differences' },
    ],
  },
];

/** Buttons on the HUD and the screens: the renderer reports the same rects the game hits. */
export const BUTTON = {
  hint: { x: 1080, y: 20, w: 92, h: 44 },
  restart: { x: 976, y: 20, w: 92, h: 44 },
  menu: { x: 872, y: 20, w: 92, h: 44 },
  play: { x: 540, y: 520, w: 200, h: 62 },
  again: { x: 540, y: 600, w: 200, h: 62 },
  how: { x: 540, y: 440, w: 200, h: 52 },
  close: { x: 540, y: 560, w: 200, h: 52 },
};

export const BEST_KEY = 'twinbanks.best.v1';
export const LEVEL_KEY = 'twinbanks.level.v1';

/** Timed audio: the game's own sounds, synthesised, no files. */
export const SFX = {
  find: { freq: 880, to: 1320, ms: 110, gain: 0.16 },
  miss: { freq: 220, to: 150, ms: 130, gain: 0.10 },
  hint: { freq: 520, to: 780, ms: 160, gain: 0.12 },
  start: { freq: 392, to: 523, ms: 140, gain: 0.12 },
  win: [{ freq: 523, ms: 120 }, { freq: 659, ms: 120 }, { freq: 784, ms: 180 }],
  tick: { freq: 1000, to: 1000, ms: 40, gain: 0.05 },
};