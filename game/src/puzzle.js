// The puzzle's state: four lantern rings, each carrying a bright moon-seam.
// Turning a ring moves its seam; when a seam rests at the top, the ring locks, the
// lantern dims one step and the room grows one step quieter. No score, no timer,
// no fail state — the puzzle only ever settles.

import { BREATHS, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, RINGS, SETTLE_SECONDS } from './config.js';

/** The seam's home: straight up, where the lantern's light runs out. */
export const HOME_DEGREES = -90;

/** Screens the session moves through, in order. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_NIGHT = 'night';

/** Normalise an angle to [0, 360). */
export function wrapDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

/** Is a ring's seam home (within half a step, so a settled ring counts)? */
export function ringAligned(ring) {
  return Math.abs(wrapDegrees(ring.angle - HOME_DEGREES)) <= ring.step / 2
    || Math.abs(wrapDegrees(ring.angle - HOME_DEGREES) - 360) <= ring.step / 2;
}

/**
 * Build a fresh puzzle from a seeded random: every ring starts turned away from home,
 * each by its own whole number of steps, so the session always opens unsolved.
 */
export function createPuzzle(random) {
  const rings = RINGS.map((spec) => {
    const start = wrapDegrees(HOME_DEGREES + random.turn(spec.step));
    return {
      radius: spec.radius,
      step: spec.step,
      glow: spec.glow,
      angle: start,
      target: start,
      locked: false,
    };
  });
  return {
    rings,
    /** Rings locked so far; also the session's progress, 0..1. */
    aligned: 0,
    /** Which ring the keyboard and drag are turning (0 = outermost). */
    selected: 0,
    /** Seconds since the last ring locked; the breathing cue waits for it to settle. */
    settle: 0,
    /** Seconds into the breathing cue, once it starts. */
    breath: 0,
    screen: SCREEN_TITLE,
  };
}

/** Turn the selected ring one step left (negative) or right (positive). */
export function nudgeRing(puzzle, direction) {
  if (puzzle.screen !== SCREEN_PLAY) return;
  const ring = puzzle.rings[puzzle.selected];
  if (ring.locked) return;
  ring.target = wrapDegrees(ring.target + direction * ring.step);
}

/** Turn a ring by a drag delta in degrees, snapped to whole steps on release. */
export function dragRing(puzzle, index, deltaDegrees) {
  if (puzzle.screen !== SCREEN_PLAY) return;
  const ring = puzzle.rings[index];
  if (ring.locked) return;
  puzzle.selected = index;
  ring.target = wrapDegrees(ring.target + deltaDegrees);
}

/** Snap every ring's target to its nearest whole step (called when a drag ends). */
export function settleRingTargets(puzzle) {
  for (const ring of puzzle.rings) {
    if (ring.locked) continue;
    ring.target = Math.round(ring.target / ring.step) * ring.step;
  }
}

/** Advance the puzzle by `dt` seconds: ease rings toward their targets, lock the home ones. */
export function stepPuzzle(puzzle, dt) {
  if (puzzle.screen === SCREEN_BREATHE) {
    puzzle.breath += dt;
    const total = BREATHS * (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
    if (puzzle.breath >= total) puzzle.screen = SCREEN_NIGHT;
    return;
  }
  if (puzzle.screen !== SCREEN_PLAY) return;

  let newlyLocked = 0;
  for (const ring of puzzle.rings) {
    if (ring.locked) continue;
    // Ease toward the target the slow way round, so a turn never jumps.
    let diff = wrapDegrees(ring.target - ring.angle);
    if (diff > 180) diff -= 360;
    ring.angle = wrapDegrees(ring.angle + diff * 0.12);
    if (Math.abs(diff) < 0.2) ring.angle = wrapDegrees(ring.target);
    if (ringAligned(ring)) {
      ring.locked = true;
      ring.angle = HOME_DEGREES;
      ring.target = HOME_DEGREES;
      newlyLocked += 1;
    }
  }
  if (newlyLocked > 0) {
    puzzle.aligned = puzzle.rings.filter((ring) => ring.locked).length;
    puzzle.settle = 0;
  }
  if (puzzle.aligned === puzzle.rings.length) {
    puzzle.settle += dt;
    if (puzzle.settle >= SETTLE_SECONDS) {
      puzzle.screen = SCREEN_BREATHE;
      puzzle.breath = 0;
    }
  }
}

/** 0..1: how far the session has wound down (locked rings over all rings). */
export function progress(puzzle) {
  return puzzle.aligned / puzzle.rings.length;
}

/** The breathing cue's phase: 'in' while the circle grows, 'out' while it shrinks. */
export function breathPhase(puzzle) {
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const into = puzzle.breath % cycle;
  return into < BREATH_IN_SECONDS
    ? { phase: 'in', t: into / BREATH_IN_SECONDS }
    : { phase: 'out', t: (into - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS };
}

/** Which breath the cue is on (1-based), for the row of small dots. */
export function breathNumber(puzzle) {
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  return Math.min(BREATHS, Math.floor(puzzle.breath / cycle) + 1);
}
