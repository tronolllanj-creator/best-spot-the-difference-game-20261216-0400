import { startLevel } from './world.js';
import { LEVELS } from './scenes.js';

export function stageShot(state, shot, rng) { // play, reef hint, caravan, complete
  if (shot === 'play') {
    startLevel(state, 0);
    state.phase = 'play';
    state.found[0] = true;
    state.found[1] = true;
    state.found[2] = true;
    state.foundCount = 3;
    state.score = 425;
    state.streak = 3;
    state.hearts = 5;
    state.hints = 3;
    state.timeLeft = 161;
    const level = LEVELS[0];
    const diff = level.diffs[3];
    state.crosshair = { x: diff.x, y: diff.y, side: 'right', visible: true };
    state.message = 'Found: the alpine observatory telescope lens';
    state.log = ['Found: the alpine observatory telescope lens', 'Found: mountain peak snowdrift', 'Found: pine tree top'];
  } else if (shot === 'reef') {
    startLevel(state, 1);
    state.phase = 'play';
    state.found[0] = true;
    state.found[1] = true;
    state.foundCount = 2;
    state.hints = 2;
    state.score = 310;
    state.streak = 1;
    state.timeLeft = 132;
    const level = LEVELS[1];
    state.hintIndex = 2;
    state.hintTime = 1.6;
    const diff = level.diffs[2];
    state.crosshair = { x: diff.x, y: diff.y, side: 'left', visible: true };
    state.message = 'Hint: look inside the shimmering ring';
    state.log = ['Found: coral branch tip', 'Found: swimming yellow fish'];
  } else if (shot === 'caravan') {
    startLevel(state, 3);
    state.phase = 'play';
    state.found[0] = true;
    state.found[1] = true;
    state.found[2] = true;
    state.found[3] = true;
    state.found[4] = true;
    state.foundCount = 5;
    state.hearts = 4;
    state.mistakes = 1;
    state.streak = 4;
    state.score = 890;
    state.timeLeft = 98;
    state.wrongMarks = [{ x: 300, y: 150, life: 1.2 }];
    state.message = 'Time did not touch that - 5 seconds lost';
    state.log = ['Found: desert tent canopy shade', 'Found: camel pack strap', 'Found: distant dune ridge'];
  } else if (shot === 'complete') {
    startLevel(state, 5);
    state.phase = 'complete';
    const level = LEVELS[5];
    for (let i = 0; i < level.diffs.length; i++) {
      state.found[i] = true;
    }
    state.foundCount = level.diffs.length;
    state.stars = [3, 2, 3, 2, 3, 3];
    state.unlocked = 6;
    state.score = 2680;
    state.banner = 'POSTCARD RESTORED!';
    state.bannerTime = 4.0;
    state.timeLeft = 85;
    state.message = 'Echo Archive secured. Press N for next postcard.';
  }
  return { screen: state.phase };
}
