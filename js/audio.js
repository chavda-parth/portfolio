import { getState } from "./state.js";

const SOUND_MANIFEST = {
  // cursor: "./assets/audio/cursor.mp3",
  // select: "./assets/audio/select.mp3",
  // back: "./assets/audio/back.mp3",
  // error: "./assets/audio/error.mp3",
  // badge: "./assets/audio/badge.mp3",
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
    // Ignore missing clip files or browser autoplay blocks
  });
}

export function playCursor() {
  playClip("cursor");
}

export function playSelect() {
  playClip("select");
}

export function playBack() {
  playClip("back");
}

export function playError() {
  playClip("error");
}

export function playBadge() {
  playClip("badge");
}
