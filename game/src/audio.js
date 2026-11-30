// The room's sound: one soft pad that starts on the player's first gesture and
// quiets as the lantern dims, plus a single low chime when a ring locks. Nothing
// here is a recording — two detuned oscillators through a low-pass filter, built
// fresh each visit, so the app ships no sound files at all.

/** The pad's base volume before the session quiets it. */
const PAD_GAIN = 0.055;

/** The chime's volume, small enough never to startle. */
const CHIME_GAIN = 0.08;

/**
 * Build the sound. Nothing plays until `begin()` is called from a user gesture,
 * which is also what browsers require before audio may start.
 */
export function createAudio() {
  let context = null;
  let padGain = null;
  let chimeOsc = null;
  let started = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      padGain = context.createGain();
      padGain.gain.value = 0;
      padGain.connect(filter);
      filter.connect(context.destination);
      // Two oscillators a few cents apart: the slow beating is the pad's warmth.
      for (const [frequency, detune] of [[110, -4], [164.81, 5], [220, 3]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        osc.detune.value = detune;
        osc.connect(padGain);
        osc.start();
      }
    } catch {
      context = null;
      return false;
    }
    return true;
  }

  return {
    /** Start the pad (first gesture only; later calls are no-ops). */
    begin() {
      if (started || !ensure()) return;
      started = true;
      context.resume().catch(() => {});
      padGain.gain.linearRampToValueAtTime(PAD_GAIN, context.currentTime + 2.5);
    },
    /** Quiet the pad with the session: progress 0 keeps it full, 1 nearly silent. */
    setProgress(value) {
      if (!context || !padGain) return;
      const target = PAD_GAIN * (1 - 0.72 * Math.min(1, Math.max(0, value)));
      padGain.gain.linearRampToValueAtTime(target, context.currentTime + 1.2);
    },
    /** One soft chime when a ring locks. */
    chime() {
      if (!context || !started) return;
      try {
        if (chimeOsc) chimeOsc.stop();
        chimeOsc = context.createOscillator();
        chimeOsc.type = 'sine';
        chimeOsc.frequency.value = 523.25;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, context.currentTime);
        gain.gain.linearRampToValueAtTime(CHIME_GAIN, context.currentTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.8);
        chimeOsc.connect(gain);
        gain.connect(context.destination);
        chimeOsc.start();
        chimeOsc.stop(context.currentTime + 2);
      } catch {
        // A chime that cannot play is simply skipped; the game plays on silently.
      }
    },
  };
}
