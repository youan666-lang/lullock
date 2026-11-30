// Lullock's constants: one place for the palette, the pacing and the puzzle's shape.
// The whole session is slow on purpose — nothing here rushes, flashes or startles.

/** Logical canvas size; the page scales it to the window. */
export const VIEW_W = 960;
export const VIEW_H = 720;

/** The lantern's centre on the canvas. */
export const CENTRE_X = VIEW_W / 2;
export const CENTRE_Y = VIEW_H / 2 + 20;

/** One ring per entry: radius, how many degrees one nudge turns it, and its glow colour. */
export const RINGS = [
  { radius: 168, step: 15, glow: '#ffd9a0' },
  { radius: 132, step: 15, glow: '#ffc98a' },
  { radius: 97, step: 15, glow: '#ffb877' },
  { radius: 64, step: 15, glow: '#ffe9c4' },
];

/** The fixed step the loop advances the puzzle by: one sixtieth of a second. */
export const STEP_SECONDS = 1 / 60;

/** Seconds a full slow turn takes if a ring were spun all the way round. */
export const TURN_SECONDS = 24;

/** How much of a ring's turn the drag follows each frame (0..1): gentle, never instant. */
export const EASE = 0.07;

/** Breathing cue: seconds in, seconds out, and how many breaths close the session. */
export const BREATH_IN_SECONDS = 5;
export const BREATH_OUT_SECONDS = 5;
export const BREATHS = 4;

/** Dusk the session opens in, and the near-night it settles into. */
export const SKY_OPEN = [52, 58, 102];
export const SKY_DIM = [11, 13, 36];

/** How dark the veil over the scene grows at full progress (0..1). */
export const VEIL_MAX = 0.5;

/** Seconds the lantern holds its glow after the last ring locks, before the breathing cue. */
export const SETTLE_SECONDS = 1.6;
