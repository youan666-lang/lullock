// A tiny seeded random, so a session (and a screenshot) can be replayed exactly.
// Mulberry32: small, deterministic, and good enough for star fields and starting offsets.

/** @param {number} seed Any integer; the same seed always gives the same stream. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [min, max). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min));
    },
    /** Next multiple of `step` degrees in [0, 360), never 0: a ring never starts aligned. */
    turn(step) {
      const turns = Math.floor(360 / step);
      return step * (1 + this.int(0, turns - 1));
    },
  };
}
