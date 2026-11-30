// Boot and the one loop: input is read every frame, the puzzle advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The session moves through four screens: title, play, breathe, night.
//
// ?seed=N fixes the starting turns. ?shot=start|mid|late|breathe (with &seed=N)
// stages that moment instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { CENTRE_X, CENTRE_Y, STEP_SECONDS } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_BEGIN, ACTION_RESTART } from './input.js';
import { createPuzzle, progress, stepPuzzle, SCREEN_BREATHE, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './puzzle.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const puzzle = createPuzzle(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));

/** Fit the fixed 960x720 view to the window, keeping its shape. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 960, window.innerHeight / 720);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(960 * scale * dpr);
  canvas.height = Math.round(720 * scale * dpr);
  canvas.style.width = `${Math.round(960 * scale)}px`;
  canvas.style.height = `${Math.round(720 * scale)}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform((canvas.width / 960), 0, 0, (canvas.height / 720), 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function runShot(name) {
  const scene = stageShot(name, puzzle, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, scene.screen === SCREEN_BREATHE ? 2.5 : 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, puzzle, { x: CENTRE_X, y: CENTRE_Y });
  let accumulator = 0;
  let last = performance.now();
  const startedAt = last;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    audio.begin();
    puzzle.screen = SCREEN_PLAY;
    announce('Playing. Drag a ring to turn it, or use the arrow keys.');
  }

  function restartSession() {
    const fresh = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
    puzzle.rings = fresh.rings;
    puzzle.aligned = 0;
    puzzle.selected = 0;
    puzzle.settle = 0;
    puzzle.breath = 0;
    puzzle.screen = SCREEN_PLAY;
    audio.setProgress(0);
    announce('Playing again. Drag a ring to turn it.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      if (puzzle.screen === SCREEN_TITLE) beginSession();
      else if (puzzle.screen === SCREEN_NIGHT) restartSession();
    }
    if (actions & ACTION_RESTART && puzzle.screen === SCREEN_NIGHT) restartSession();
  }

  function step() {
    const before = puzzle.aligned;
    stepPuzzle(puzzle, STEP_SECONDS);
    if (puzzle.aligned > before) {
      audio.chime();
      audio.setProgress(progress(puzzle));
      if (puzzle.aligned === puzzle.rings.length) {
        announce('All four rings home. Breathe with the lantern.');
      } else {
        announce(`${puzzle.aligned} of ${puzzle.rings.length} rings home. The room grows quieter.`);
      }
    }
    if (puzzle.screen === SCREEN_BREATHE && puzzle.breath === 0) {
      announce('Breathe in… and out, slowly, four times.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (puzzle.screen === SCREEN_PLAY || puzzle.screen === SCREEN_BREATHE) {
      while (accumulator >= STEP_SECONDS) {
        step();
        accumulator -= STEP_SECONDS;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(puzzle, (now - startedAt) / 1000);
  }

  // Leaving the tab quiets the pad rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setProgress(1);
    else audio.setProgress(progress(puzzle));
  });

  // A click anywhere also begins: the title screen is one big gentle button.
  canvas.addEventListener('pointerdown', () => {
    if (puzzle.screen === SCREEN_TITLE) beginSession();
    else audio.begin();
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
