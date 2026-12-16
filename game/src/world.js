import { LEVELS, levelByIndex } from './scenes.js';

export function createWorld(rng, seed) { // hearts, hints, streak and countdown live here
  return {
    phase: 'title',
    levelIndex: 0,
    stars: [0, 0, 0, 0, 0, 0],
    unlocked: 1,
    found: [],
    foundCount: 0,
    mistakes: 0,
    hearts: 5,
    hints: 3,
    hintIndex: -1,
    hintTime: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: 0,
    message: '',
    log: [],
    floaters: [],
    wrongMarks: [],
    crosshair: { x: 300, y: 174, side: 'left', visible: false },
    banner: '',
    bannerTime: 0,
    shake: 0,
    time: 0,
    rng,
    seed
  };
}

export function startLevel(state, idx) {
  const level = levelByIndex(idx);
  state.levelIndex = idx;
  state.found = new Array(level.diffs.length).fill(false);
  state.foundCount = 0;
  state.hearts = 5;
  state.hints = 3;
  state.hintIndex = -1;
  state.hintTime = 0;
  state.streak = 0;
  state.mistakes = 0;
  state.timeLeft = level.time;
  state.message = 'Find ' + level.diffs.length + ' edits in ' + level.name;
  state.log = [];
  state.floaters = [];
  state.wrongMarks = [];
  state.banner = '';
  state.bannerTime = 0;
  state.shake = 0;
  state.phase = 'play';
}

export function remaining(state) {
  const level = levelByIndex(state.levelIndex);
  return level.diffs.length - state.foundCount;
}

export function clickPanel(state, side, x, y) {
  if (state.phase !== 'play') return ['invalid'];
  const level = levelByIndex(state.levelIndex);
  let bestDiff = -1;
  let bestDist = 999999;
  for (let i = 0; i < level.diffs.length; i++) {
    if (state.found[i]) continue;
    const d = level.diffs[i];
    const dx = d.x - x;
    const dy = d.y - y;
    const dist = dx * dx + dy * dy;
    const tol = d.r + 10;
    if (dist <= tol * tol && dist < bestDist) {
      bestDist = dist;
      bestDiff = i;
    }
  }

  if (bestDiff !== -1) {
    state.found[bestDiff] = true;
    state.foundCount++;
    state.streak++;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    const pts = 100 + (state.streak - 1) * 25;
    state.score += pts;
    const d = level.diffs[bestDiff];
    state.floaters.push({
      x: d.x,
      y: d.y,
      side: side,
      text: '+' + pts,
      color: '#38bdf8',
      life: 1.0
    });
    state.message = 'Found: ' + d.label;
    state.log.unshift('Found: ' + d.label);
    if (state.log.length > 8) state.log.pop();

    if (state.foundCount === level.diffs.length) {
      state.phase = 'complete';
      state.banner = 'POSTCARD RESTORED!';
      state.bannerTime = 5.0;
      const timeBonus = Math.floor(state.timeLeft) * 10;
      state.score += timeBonus;

      let starCount = 1;
      if (state.mistakes === 0 && state.hints === 0 && state.timeLeft > level.time * 0.4) {
        starCount = 3;
      } else if (state.mistakes + state.hints <= 2) {
        starCount = 2;
      }
      if (starCount > state.stars[state.levelIndex]) {
        state.stars[state.levelIndex] = starCount;
      }
      const nextUnl = state.levelIndex + 2;
      if (nextUnl > state.unlocked && nextUnl <= 6) {
        state.unlocked = nextUnl;
      }
      return ['found', 'complete'];
    }
    return ['found'];
  } else {
    state.mistakes++;
    state.hearts--;
    state.streak = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.wrongMarks.push({ x, y, life: 1.2 });
    state.shake = 0.35;
    state.message = 'Time did not touch that - 5 seconds lost';
    if (state.hearts <= 0) {
      state.phase = 'failed';
      state.banner = 'THE ARCHIVE CLOSES';
      state.bannerTime = 5.0;
      return ['wrong', 'failed'];
    }
    return ['wrong'];
  }
}

export function useHint(state) {
  if (state.phase !== 'play') return 'invalid';
  if (state.hints <= 0) return 'invalid';
  const level = levelByIndex(state.levelIndex);
  const unfound = [];
  for (let i = 0; i < level.diffs.length; i++) {
    if (!state.found[i]) unfound.push(i);
  }
  if (unfound.length === 0) return 'invalid';

  let targetIdx = unfound[0];
  if (state.rng && typeof state.rng.pick === 'function') {
    targetIdx = state.rng.pick(unfound);
  }

  state.hints--;
  state.hintIndex = targetIdx;
  state.hintTime = 2.0;
  state.score = Math.max(0, state.score - 150);
  const d = level.diffs[targetIdx];
  state.message = 'Hint: look near ' + d.label;
  return 'hint';
}

export function step(state, dt) {
  state.time += dt;
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt);
  }
  if (state.bannerTime > 0) {
    state.bannerTime -= dt;
    if (state.bannerTime <= 0) state.banner = '';
  }
  if (state.hintTime > 0) {
    state.hintTime -= dt;
    if (state.hintTime <= 0) {
      state.hintIndex = -1;
    }
  }

  for (let i = state.floaters.length - 1; i >= 0; i--) {
    const f = state.floaters[i];
    f.y -= dt * 25;
    f.life -= dt;
    if (f.life <= 0) {
      state.floaters.splice(i, 1);
    }
  }

  for (let i = state.wrongMarks.length - 1; i >= 0; i--) {
    const w = state.wrongMarks[i];
    w.life -= dt;
    if (w.life <= 0) {
      state.wrongMarks.splice(i, 1);
    }
  }

  if (state.phase === 'play') {
    const prevTime = state.timeLeft;
    state.timeLeft -= dt;
    const prevSec = Math.floor(prevTime);
    const currSec = Math.floor(state.timeLeft);
    if (currSec < prevSec && currSec >= 0 && currSec < 11) {
      // tick event concept handled by caller if needed
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = 'failed';
      state.banner = 'THE ARCHIVE CLOSES';
      state.bannerTime = 5.0;
    }
  }
}
