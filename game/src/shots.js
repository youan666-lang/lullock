// Screenshot staging: ?shot=start|mid|late|breathe (with &seed=N) paints one moment
// of a real session instead of running the loop, twice, then sets window.__shotReady
// so a screenshot can be taken. Every shot is a true render of the app's own code.

import { HOME_DEGREES, SCREEN_BREATHE, SCREEN_PLAY, wrapDegrees } from './puzzle.js';

/**
 * Put `puzzle` into the named moment. `random` supplies fresh starting offsets for
 * the rings a shot leaves unaligned, so each shot still looks like a played session.
 */
export function stageShot(name, puzzle, random) {
  const rings = puzzle.rings;
  if (name === 'start') {
    // The opening: every ring turned away from home, the sky at its brightest.
    puzzle.screen = SCREEN_PLAY;
    puzzle.aligned = 0;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'mid') {
    // Halfway: two rings home, two still turning, the sky already dimming.
    rings[0].angle = HOME_DEGREES;
    rings[0].target = HOME_DEGREES;
    rings[0].locked = true;
    rings[1].angle = HOME_DEGREES;
    rings[1].target = HOME_DEGREES;
    rings[1].locked = true;
    rings[2].angle = wrapDegrees(HOME_DEGREES + random.turn(15));
    rings[2].target = rings[2].angle;
    rings[3].angle = wrapDegrees(HOME_DEGREES + random.turn(15));
    rings[3].target = rings[3].angle;
    puzzle.aligned = 2;
    puzzle.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'late') {
    // Almost home: three rings locked, the last one a few slow steps away, nearly night.
    for (let i = 0; i < 3; i += 1) {
      rings[i].angle = HOME_DEGREES;
      rings[i].target = HOME_DEGREES;
      rings[i].locked = true;
    }
    rings[3].angle = wrapDegrees(HOME_DEGREES + 45);
    rings[3].target = rings[3].angle;
    puzzle.aligned = 3;
    puzzle.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breathe') {
    // The close: every ring home, the lantern asleep, the first breath half drawn.
    for (const ring of rings) {
      ring.angle = HOME_DEGREES;
      ring.target = HOME_DEGREES;
      ring.locked = true;
    }
    puzzle.aligned = rings.length;
    puzzle.screen = SCREEN_BREATHE;
    puzzle.breath = 2.5;
    return { screen: SCREEN_BREATHE };
  }
  return { screen: puzzle.screen };
}
