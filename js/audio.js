import { getState } from "./state.js";

let audioCtx = null;

/**
 * Lazily creates and resumes the browser AudioContext after a user gesture.
 */
export function unlockAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {
      // Ignore autoplay block if triggered outside a direct user gesture
    });
  }

  return audioCtx;
}

/**
 * Plays a single synthesized tone with a fast exponential decay to avoid audio clicks.
 */
function playTone({ freq, endFreq = null, duration = 0.08, type = "sine", volume = 0.12, delay = 0 }) {
  if (!getState().audioEnabled) return;

  const ctx = unlockAudio();
  if (!ctx || ctx.state !== "running") return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
  }

  // Smooth ramp up and exponential fade out prevents speaker pops
  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

/**
 * Subtle high tick when moving focus between tiles or buttons.
 */
export function playCursor() {
  playTone({ freq: 520, endFreq: 620, duration: 0.045, type: "triangle", volume: 0.08 });
}

/**
 * Crisp two-note confirmation chirp when launching a cartridge or applet.
 */
export function playSelect() {
  playTone({ freq: 587.33, duration: 0.06, type: "sine", volume: 0.11, delay: 0 });
  playTone({ freq: 880, duration: 0.09, type: "sine", volume: 0.11, delay: 0.055 });
}

/**
 * Soft downward step when navigating back or closing a screen.
 */
export function playBack() {
  playTone({ freq: 440, endFreq: 293.66, duration: 0.08, type: "triangle", volume: 0.1 });
}

/**
 * Low double-buzz for invalid actions or 404 routes.
 */
export function playError() {
  playTone({ freq: 180, duration: 0.07, type: "sawtooth", volume: 0.07, delay: 0 });
  playTone({ freq: 145, duration: 0.1, type: "sawtooth", volume: 0.07, delay: 0.08 });
}

/**
 * Bright three-note arpeggio chime when a visitor badge unlocks.
 */
export function playBadge() {
  playTone({ freq: 523.25, duration: 0.08, type: "triangle", volume: 0.12, delay: 0 });
  playTone({ freq: 659.25, duration: 0.08, type: "triangle", volume: 0.12, delay: 0.07 });
  playTone({ freq: 1046.5, duration: 0.18, type: "triangle", volume: 0.13, delay: 0.14 });
}
