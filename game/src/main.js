import { CONFIG, PANEL_LEFT, PANEL_RIGHT, BUTTONS } from './config.js';
import { createRng } from './random.js';
import { createWorld, startLevel, clickPanel, useHint, step } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js'; // twin panels, rings both sides, remaining counter
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game'); // fixed 1280x480 logical stage
const statusEl = document.getElementById('status');

if (!canvas) {
  throw new Error('Canvas element #game not found');
}

const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const shotParam = params.get('shot');

let seed = 1337;
if (seedParam !== null) {
  const parsed = parseInt(seedParam, 10);
  if (!isNaN(parsed)) seed = parsed;
}

let rng = createRng(seed);
let state = createWorld(rng, seed);

try {
  if (shotParam) {
    stageShot(state, shotParam, rng); // mutates state in place, returns {screen}
  } else {
    startLevel(state, 0);
  }
} catch (err) {
  window.__shotError = err.message || String(err);
  throw err;
}

let lastTime = 0;

function eventListener(ev) {
  if (ev === 'found') audio.found(state.streak);
  else if (ev === 'wrong') audio.wrong();
  else if (ev === 'hint') audio.hint();
  else if (ev === 'complete') audio.complete();
  else if (ev === 'failed') audio.failed();
  else if (ev === 'tick') audio.tick();
}

function update(dt) {
  audio.unlock();
  
  const hoverPos = input.hover();
  if (hoverPos) {
    state.crosshair.x = hoverPos.x;
    state.crosshair.y = hoverPos.y;
    state.crosshair.side = hoverPos.side;
    state.crosshair.visible = hoverPos.visible;
  }

  const clicks = input.takeClicks();
  for (let i = 0; i < clicks.length; i++) {
    const c = clicks[i];
    audio.click();
    if (state.phase === 'title') {
      startLevel(state, state.levelIndex);
      state.phase = 'play';
    } else if (state.phase === 'play') {
      if (
        c.x >= PANEL_LEFT.x && c.x <= PANEL_LEFT.x + PANEL_LEFT.w &&
        c.y >= PANEL_LEFT.y && c.y <= PANEL_LEFT.y + PANEL_LEFT.h
      ) {
        clickPanel(state, 'left', c.x - PANEL_LEFT.x, c.y - PANEL_LEFT.y, eventListener);
      } else if (
        c.x >= PANEL_RIGHT.x && c.x <= PANEL_RIGHT.x + PANEL_RIGHT.w &&
        c.y >= PANEL_RIGHT.y && c.y <= PANEL_RIGHT.y + PANEL_RIGHT.h
      ) {
        clickPanel(state, 'right', c.x - PANEL_RIGHT.w - 44, c.y - PANEL_RIGHT.y, eventListener);
      } else if (
        c.x >= BUTTONS.hint.x && c.x <= BUTTONS.hint.x + BUTTONS.hint.w &&
        c.y >= BUTTONS.hint.y && c.y <= BUTTONS.hint.y + BUTTONS.hint.h
      ) {
        useHint(state, eventListener);
      }
    } else if (state.phase === 'complete') {
      if (state.levelIndex < 5) {
        startLevel(state, state.levelIndex + 1);
        state.phase = 'play';
      } else {
        state.phase = 'title';
      }
    } else if (state.phase === 'failed') {
      startLevel(state, state.levelIndex);
      state.phase = 'play';
    }
  }

  if (input.takeAction('confirm')) {
    audio.click();
    if (state.phase === 'title') {
      startLevel(state, state.levelIndex);
      state.phase = 'play';
    } else if (state.phase === 'play' && state.crosshair.visible) {
      clickPanel(state, state.crosshair.side, state.crosshair.x, state.crosshair.y, eventListener);
    } else if (state.phase === 'complete') {
      if (state.levelIndex < 5) {
        startLevel(state, state.levelIndex + 1);
        state.phase = 'play';
      } else {
        state.phase = 'title';
      }
    } else if (state.phase === 'failed') {
      startLevel(state, state.levelIndex);
      state.phase = 'play';
    }
  }

  if (input.takeAction('hint')) {
    useHint(state, eventListener);
  }

  if (input.takeAction('restart')) {
    audio.click();
    startLevel(state, state.levelIndex);
    state.phase = 'play';
  }

  if (input.takeAction('mute')) {
    audio.setMuted(!audio.muted);
  }

  if (input.takeAction('next')) {
    if (state.phase === 'complete' && state.levelIndex < 5) {
      audio.click();
      startLevel(state, state.levelIndex + 1);
      state.phase = 'play';
    }
  }

  if (input.takeAction('title')) {
    audio.click();
    state.phase = 'title';
  }

  for (let lv = 1; lv <= 6; lv++) {
    if (input.takeAction('level' + lv) && lv - 1 < state.unlocked) {
      audio.click();
      startLevel(state, lv - 1);
      state.phase = 'play';
    }
  }

  step(state, dt, eventListener);

  if (statusEl) {
    statusEl.textContent = `phase: ${state.phase} | remain: ${state.found.filter(v => !v).length}`;
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  let dt = (timestamp - lastTime) / 1000;
  if (dt > 0.05) dt = 0.05;
  lastTime = timestamp;

  update(dt);
  renderer.draw(state);

  if (shotParam && !window.__shotReady) {
    window.__shotReady = true;
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame((ts) => {
  lastTime = ts;
  renderer.draw(state);
  if (shotParam) {
    window.__shotReady = true;
  }
  requestAnimationFrame(loop);
});
