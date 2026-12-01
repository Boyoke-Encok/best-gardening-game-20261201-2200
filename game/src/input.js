// Mouse and keyboard input, converted into the game's logical 1280x720 space.
// This module only records what happened; main.js decides what a click means
// on the current screen.

import { FIELD } from './config.js';

export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.push(key);
    if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
  });

  return {
    mouse,
    /** Clicks since the last call, in logical coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Keys pressed since the last call, lowercased single characters as-is. */
    takeKeys() {
      return keys.splice(0, keys.length);
    },
  };
}

/** True when a point lies inside a rectangle. */
export function hit(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
