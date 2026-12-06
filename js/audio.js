import { getState } from "./state.js";

// Map each UI action to its future audio clip path inside ./assets/audio/
const SOUND_MANIFEST = {
  cursor: "./assets/audio/cursor.mp3",
  select: "./assets/audio/select.mp3",
  back: "./assets/audio/back.mp3",
  error: "./assets/audio/error.mp3",
  badge: "./assets/audio/badge.mp3",
};

const clipCache = new Map();

/**
 * Preloads clip metadata once the visitor explicitly enables audio.
 */
export function unlockAudio() {
  for (const [key, src] of Object.entries(SOUND_MANIFEST)) {
    if (!clipCache.has(key)) {
      const audio = new Audio(src);
      audio.preload = "auto";
      clipCache.set(key, audio);
    }
  }
}

/**
 * Plays a cached audio clip if SFX is enabled and the file is available.
 */
function playClip(key) {
  if (!getState().audioEnabled) return;

  if (!clipCache.has(key)) {
    unlockAudio();
  }

  const baseAudio = clipCache.get(key);
  if (!baseAudio) return;

  // Clone node so rapid cursor ticks overlap cleanly instead of cutting off
  const instance = baseAudio.cloneNode();
  instance.volume = 0.5;
  instance.play().catch(() => {
    // Silently ignore missing clip files (before Phase 5 assets are added)
    // or browser autoplay blocks
  });
}


/**
 * Subtle high tick when moving focus between tiles or buttons.
 */
export function playCursor() {
  playClip("cursor");
}

/**
 * Crisp two-note confirmation chirp when launching a cartridge or applet.
 */
export function playSelect() {
  playClip("select");
}

/**
 * Soft downward step when navigating back or closing a screen.
 */
export function playBack() {
  playClip("back");
}

/**
 * Low double-buzz for invalid actions or 404 routes.
 */
export function playError() {
  playClip("error");
}

/**
 * Bright three-note arpeggio chime when a visitor badge unlocks.
 */
export function playBadge() {
  playClip("badge");
}
