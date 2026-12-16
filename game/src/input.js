import { CONFIG, PANEL_LEFT, PANEL_RIGHT } from './config.js';

export function createInput(canvas) { // arrows move the echo cursor, Enter clicks
  let clicks = [];
  let actions = {};
  let lastHover = null;

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CONFIG.W / rect.width;
    const scaleY = CONFIG.H / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    return { x, y };
  }

  window.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key === 'ArrowUp') { actions['up'] = true; e.preventDefault(); }
    if (key === 'ArrowDown') { actions['down'] = true; e.preventDefault(); }
    if (key === 'ArrowLeft') { actions['left'] = true; e.preventDefault(); }
    if (key === 'ArrowRight') { actions['right'] = true; e.preventDefault(); }
    if (key === 'Enter' || key === ' ') { actions['confirm'] = true; e.preventDefault(); }
    if (key === 'h' || key === 'H') { actions['hint'] = true; e.preventDefault(); }
    if (key === 'r' || key === 'R') { actions['restart'] = true; e.preventDefault(); }
    if (key === 'm' || key === 'M') { actions['mute'] = true; e.preventDefault(); }
    if (key === 'n' || key === 'N') { actions['next'] = true; e.preventDefault(); }
    if (key === 'Escape') { actions['title'] = true; e.preventDefault(); }
    if (key >= '1' && key <= '6') {
      actions['level' + key] = true;
      e.preventDefault();
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const pos = toLogical(e.clientX, e.clientY);
    lastHover = pos;
  });

  canvas.addEventListener('mouseleave', () => {
    lastHover = null;
  });

  canvas.addEventListener('click', (e) => {
    const pos = toLogical(e.clientX, e.clientY);
    if (
      (pos.x >= PANEL_LEFT.x && pos.x <= PANEL_LEFT.x + PANEL_LEFT.w &&
       pos.y >= PANEL_LEFT.y && pos.y <= PANEL_LEFT.y + PANEL_LEFT.h) ||
      (pos.x >= PANEL_RIGHT.x && pos.x <= PANEL_RIGHT.x + PANEL_RIGHT.w &&
       pos.y >= PANEL_RIGHT.y && pos.y <= PANEL_RIGHT.y + PANEL_RIGHT.h)
    ) {
      clicks.push(pos);
    }
  });

  return {
    takeClicks() {
      const current = clicks;
      clicks = [];
      return current;
    },
    takeAction(name) {
      if (actions[name]) {
        actions[name] = false;
        return true;
      }
      return false;
    },
    hover() {
      return lastHover;
    }
  };
}
