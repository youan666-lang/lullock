// The painter: everything the player sees is drawn here, on one canvas, from the
// puzzle's state alone — so a screenshot is always a true picture of the game.
// The palette is a low-contrast dusk that stays readable as it darkens.

import {
  BREATHS,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  CENTRE_X,
  CENTRE_Y,
  SKY_DIM,
  SKY_OPEN,
  VEIL_MAX,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { HOME_DEGREES, SCREEN_BREATHE, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE, breathNumber, breathPhase, progress } from './puzzle.js';

const TAU = Math.PI * 2;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColour(open, dim, t) {
  return `rgb(${Math.round(lerp(open[0], dim[0], t))}, ${Math.round(lerp(open[1], dim[1], t))}, ${Math.round(lerp(open[2], dim[2], t))})`;
}

function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** A fixed star field, scattered once from the seed so every visit shares the same sky. */
function makeStars(random, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random.next() * VIEW_W,
      y: random.next() * VIEW_H * 0.62,
      r: 0.6 + random.next() * 1.5,
      phase: random.next() * TAU,
    });
  }
  return stars;
}

/** A fixed set of hills, so the horizon never jumps between visits. */
function makeHills(random) {
  const hills = [];
  let x = -40;
  while (x < VIEW_W + 80) {
    const w = 180 + random.next() * 220;
    hills.push({ x, w, h: 46 + random.next() * 70 });
    x += w * 0.72;
  }
  return hills;
}

/** @param {HTMLCanvasElement} canvas */
export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const stars = makeStars(random, 90);
  const hills = makeHills(random);
  // Each ring's broken arc pattern: three arcs and three gaps, fixed per ring.
  const patterns = [
    [140, 40, 90, 55, 70, 60],
    [120, 70, 80, 45, 95, 50],
    [150, 35, 100, 60, 65, 55],
    [110, 60, 130, 40, 90, 45],
  ];

  function drawSky(value) {
    ctx.fillStyle = mixColour(SKY_OPEN, SKY_DIM, value);
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars come out as the sky darkens; they only ever twinkle, never flash.
    for (const star of stars) {
      const alpha = (0.25 + 0.55 * value) * (0.75 + 0.25 * Math.sin(star.phase + value * 2));
      ctx.globalAlpha = Math.max(0.08, Math.min(0.9, alpha));
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHills(value) {
    ctx.fillStyle = mixColour([38, 44, 84], [8, 10, 28], value);
    for (const hill of hills) {
      ctx.beginPath();
      ctx.moveTo(hill.x, VIEW_H);
      ctx.quadraticCurveTo(hill.x + hill.w / 2, VIEW_H - hill.h * 2, hill.x + hill.w, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawRing(ring, index, value, time) {
    const arcPattern = patterns[index % patterns.length];
    const baseAlpha = ring.locked ? 0.95 : 0.55 + 0.25 * (1 - value);
    // The ring's own glow, stronger once it locks.
    const glow = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, ring.radius - 30, CENTRE_X, CENTRE_Y, ring.radius + 30);
    glow.addColorStop(0, 'rgba(255, 190, 120, 0)');
    glow.addColorStop(0.5, ring.locked ? 'rgba(255, 190, 120, 0.10)' : 'rgba(255, 190, 120, 0.04)');
    glow.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, ring.radius + 30, 0, TAU);
    ctx.fill();

    // The broken arc: three lit stretches with gaps between them.
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ring.glow;
    ctx.globalAlpha = baseAlpha;
    let cursor = degreesToRadians(ring.angle);
    for (let i = 0; i < arcPattern.length; i += 2) {
      const span = degreesToRadians(arcPattern[i]);
      const gap = degreesToRadians(arcPattern[i + 1]);
      ctx.beginPath();
      ctx.arc(CENTRE_X, CENTRE_Y, ring.radius, cursor, cursor + span);
      ctx.stroke();
      cursor += span + gap;
    }
    ctx.globalAlpha = 1;

    // The moon-seam: a small bright diamond at the ring's own zero, the piece to bring home.
    const seam = degreesToRadians(ring.angle);
    const sx = CENTRE_X + Math.cos(seam) * ring.radius;
    const sy = CENTRE_Y + Math.sin(seam) * ring.radius;
    const pulse = ring.locked ? 1 + 0.08 * Math.sin(time * 1.4) : 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(seam + Math.PI / 4);
    ctx.fillStyle = ring.locked ? '#fff3d6' : ring.glow;
    ctx.globalAlpha = ring.locked ? 1 : 0.9;
    const s = 7 * pulse;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawSelection(puzzle) {
    const ring = puzzle.rings[puzzle.selected];
    if (ring.locked || puzzle.screen !== SCREEN_PLAY) return;
    ctx.save();
    ctx.setLineDash([2, 9]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 233, 196, 0.5)';
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, ring.radius + 24, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawHeart(value) {
    // The lantern's heart: a small moon that brightens as the rings settle.
    const glow = 0.35 + 0.65 * value;
    const radial = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, 2, CENTRE_X, CENTRE_Y, 46);
    radial.addColorStop(0, `rgba(255, 240, 205, ${0.85 * glow})`);
    radial.addColorStop(0.45, `rgba(255, 205, 140, ${0.4 * glow})`);
    radial.addColorStop(1, 'rgba(255, 205, 140, 0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 46, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 13, 0, TAU);
    ctx.fill();
  }

  function drawHomeMarker() {
    // One fixed star at twelve o'clock, above the outer ring: where every seam belongs.
    const y = CENTRE_Y - 168 - 34;
    ctx.fillStyle = 'rgba(255, 233, 196, 0.85)';
    ctx.save();
    ctx.translate(CENTRE_X, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  function drawText(lines, y, size, colour, weight = '400') {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of lines) {
      ctx.fillText(line, VIEW_W / 2, y);
      y += size * 1.5;
    }
  }

  function drawProgressDots(puzzle, y) {
    const n = puzzle.rings.length;
    const gap = 26;
    const startX = VIEW_W / 2 - ((n - 1) * gap) / 2;
    puzzle.rings.forEach((ring, i) => {
      ctx.beginPath();
      ctx.arc(startX + i * gap, y, 5, 0, TAU);
      ctx.fillStyle = ring.locked ? '#ffe9c4' : 'rgba(255, 233, 196, 0.28)';
      ctx.fill();
    });
  }

  function drawWordmark() {
    // A small name in the corner, so the game is named in every screenshot.
    ctx.fillStyle = 'rgba(255, 233, 196, 0.75)';
    ctx.font = `600 15px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('L u l l o c k', 28, 34);
  }

  function drawTitle(puzzle) {
    drawText(['Lullock'], 108, 54, '#ffe9c4', '600');
    drawText(['one slow puzzle before sleep'], 158, 19, 'rgba(232, 236, 255, 0.75)');
    drawText(['Click or press Space to begin'], VIEW_H - 64, 17, 'rgba(232, 236, 255, 0.6)');
  }

  function drawHints(puzzle) {
    const value = progress(puzzle);
    const lines = value === 0
      ? ['Drag a ring to turn it  ·  ← → turn the chosen ring  ·  Tab chooses a ring']
      : value < 1
        ? ['The room grows darker and quieter as each ring settles']
        : ['All four rings home. Breathe with the lantern.'];
    drawText(lines, VIEW_H - 46, 16, 'rgba(232, 236, 255, 0.62)');
    drawProgressDots(puzzle, VIEW_H - 84);
  }

  function drawBreath(puzzle) {
    const { phase, t } = breathPhase(puzzle);
    const ease = t * t * (3 - 2 * t);
    const radius = phase === 'in' ? 60 + ease * 90 : 150 - ease * 90;
    const glow = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, 10, CENTRE_X, CENTRE_Y, radius + 60);
    glow.addColorStop(0, 'rgba(255, 220, 160, 0.28)');
    glow.addColorStop(1, 'rgba(255, 220, 160, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, radius + 60, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, radius, 0, TAU);
    ctx.strokeStyle = 'rgba(255, 233, 196, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText([phase === 'in' ? 'Breathe in…' : 'Breathe out…'], CENTRE_Y - radius - 46, 26, '#ffe9c4');
    drawText([`breath ${breathNumber(puzzle)} of ${BREATHS}`], CENTRE_Y + radius + 40, 16, 'rgba(232, 236, 255, 0.6)');
  }

  function drawNight() {
    drawText(['Good night.'], VIEW_H / 2 - 20, 44, '#ffe9c4', '600');
    drawText(['The lantern is asleep. Press R to drift again.'], VIEW_H / 2 + 36, 18, 'rgba(232, 236, 255, 0.65)');
  }

  return {
    /** Paint the puzzle as it is right now. `time` is seconds since the page opened. */
    draw(puzzle, time) {
      const value = progress(puzzle);
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      drawSky(value);
      drawHills(value);
      drawHomeMarker();
      for (let i = 0; i < puzzle.rings.length; i += 1) {
        drawRing(puzzle.rings[i], i, value, time);
      }
      drawHeart(value);
      drawSelection(puzzle);
      // The veil: the scene itself dims as the session winds down; the words stay clear.
      if (value > 0) {
        ctx.fillStyle = `rgba(5, 6, 20, ${VEIL_MAX * value})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      if (puzzle.screen === SCREEN_TITLE) drawTitle(puzzle);
      else if (puzzle.screen === SCREEN_PLAY) { drawWordmark(); drawHints(puzzle); }
      else if (puzzle.screen === SCREEN_BREATHE) { drawWordmark(); drawBreath(puzzle); }
      else if (puzzle.screen === SCREEN_NIGHT) drawNight();
    },
  };
}
