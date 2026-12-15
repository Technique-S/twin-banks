// Boot: read the query string, build the game, and expose a handle for the screenshot tool.
import { createGame } from './game.js';

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const shot = params.get('shot');
const levelIndex = Math.min(2, Math.max(0, Number.parseInt(params.get('level') ?? '0', 10) || 0));
const found = (params.get('found') ?? '').split(',').filter(Boolean).map(Number);
const preset = shot ? {
  screen: shot === 'title' ? 'title' : shot,
  levelIndex,
  foundIds: found,
  misses: params.has('misses') ? Number.parseInt(params.get('misses'), 10) : 0,
  timeLeft: params.has('time') ? Number.parseFloat(params.get('time')) : null,
  elapsed: params.has('elapsed') ? Number.parseFloat(params.get('elapsed')) : null,
  result: params.get('result') ?? 'cleared',
  bestForLevel: params.has('best') ? Number.parseInt(params.get('best'), 10) : 0,
} : null;

window.addEventListener('error', (e) => { document.title = `ERR ${e.message}`; console.error(e.message); });
const game = createGame(canvas, { seed, preset });
window.__twinBanks = game;
if (shot) document.body.dataset.shot = shot;