import { getState } from "./state.ts";

type SoundKey = "cursor" | "select" | "back" | "error" | "badge";

const SOUND_MANIFEST: Partial<Record<SoundKey, string>> = {
  // cursor: "./assets/audio/cursor.mp3",
  // select: "./assets/audio/select.mp3",
  // back: "./assets/audio/back.mp3",
  // error: "./assets/audio/error.mp3",
  // badge: "./assets/audio/badge.mp3",
};

const clipCache = new Map<string, HTMLAudioElement>();

export function unlockAudio(): void {
  for (const [key, src] of Object.entries(SOUND_MANIFEST)) {
    if (!src || clipCache.has(key)) continue;
    const audio = new Audio(src);
    audio.preload = "auto";
    clipCache.set(key, audio);
  }
}

function playClip(key: SoundKey): void {
  if (!getState().audioEnabled) return;

  if (!clipCache.has(key)) {
    unlockAudio();
  }

  const baseAudio = clipCache.get(key);
  if (!baseAudio) return;

  // Clone node so rapid cursor ticks overlap cleanly instead of cutting off
  const instance = baseAudio.cloneNode() as HTMLAudioElement;
  instance.volume = 0.5;
  instance.play().catch(() => {
    // Ignore missing clip files or browser autoplay blocks
  });
}

export function playCursor(): void {
  playClip("cursor");
}

export function playSelect(): void {
  playClip("select");
}

export function playBack(): void {
  playClip("back");
}

export function playError(): void {
  playClip("error");
}

export function playBadge(): void {
  playClip("badge");
}
