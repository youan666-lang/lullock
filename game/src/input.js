// Input: the mouse and the keyboard, both slow and forgiving.
// Dragging a ring turns it; the arrow keys turn the selected ring one step at a
// time; Tab (or 1–4) chooses a ring; Space begins; R begins again after good night.

import { dragRing, nudgeRing, settleRingTargets } from './puzzle.js';

/** Action bits the main loop reads each frame. */
export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;

/** @param {HTMLCanvasElement} canvas The game canvas, already sized to the view. */
export function createInput(canvas, puzzle, centre) {
  let actions = 0;
  let dragging = -1;
  let lastAngle = 0;

  function angleOf(event) {
    // Pointer math must live in the canvas's own pixel space: the centre arrives in
    // logical 960x720 units, so scale it by the same factor the canvas was fitted with.
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / 960;
    const scaleY = canvas.height / 720;
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width - centre.x * scaleX;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height - centre.y * scaleY;
    return { angle: (Math.atan2(y, x) * 180) / Math.PI, distance: Math.hypot(x / scaleX, y / scaleY) };
  }

  function pickRing(distance) {
    let best = -1;
    let bestGap = Infinity;
    puzzle.rings.forEach((ring, index) => {
      const gap = Math.abs(distance - ring.radius);
      if (gap < bestGap && gap < 34) {
        bestGap = gap;
        best = index;
      }
    });
    return best;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const { angle, distance } = angleOf(event);
    const index = pickRing(distance);
    if (index === -1) return;
    dragging = index;
    lastAngle = angle;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging === -1) return;
    const { angle } = angleOf(event);
    let delta = angle - lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastAngle = angle;
    dragRing(puzzle, dragging, delta);
  });

  function endDrag() {
    if (dragging === -1) return;
    dragging = -1;
    settleRingTargets(puzzle);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      nudgeRing(puzzle, -1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      nudgeRing(puzzle, 1);
      event.preventDefault();
    } else if (event.key === 'Tab') {
      puzzle.selected = (puzzle.selected + 1) % puzzle.rings.length;
      event.preventDefault();
    } else if (event.key >= '1' && event.key <= '4') {
      puzzle.selected = Number(event.key) - 1;
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_RESTART;
    }
  });

  return {
    /** Actions raised since the last read; reading clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
