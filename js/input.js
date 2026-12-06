import { playCursor, playSelect, playBack } from "./audio.js";
import { navigate } from "./router.js";

let focusableElements = [];
let focusedIndex = -1;
let onBackHandler = null;
let onGamepadChangeCallback = null;

let rafId = null;
let isGamepadConnected = false;
let lastRepeatTime = 0;
let prevButtons = { a: false, b: false };
const REPEAT_DELAY_MS = 180;
const STICK_DEADZONE = 0.5;

/**
 * Queries all [data-focusable] targets 
 * inside the given container (default: #app-view)
 * and syncs hover/focus listeners 
 * so mouse, keyboard, and gamepad share one cursor.
 */
export function refreshFocusables(
  container = document.getElementById("app-view"), options = {}) {
  focusableElements.forEach((el) => el.classList.remove("is-focused"));

  focusableElements = container
    ? Array.from(container.querySelectorAll("[data-focusable]"))
    : [];

  focusedIndex = -1;
  onBackHandler = typeof options.onBack === "function" ? options.onBack : null;

  focusableElements.forEach((el, idx) => {
    el.addEventListener("pointerenter", () => {
      if (focusedIndex !== idx) {
        setFocusedIndex(idx, { playSound: false, scrollIntoView: false });
      }
    });
  });

  if (options.autoFocusFirst && focusableElements.length > 0) {
    setFocusedIndex(0, { playSound: false, scrollIntoView: false });
  }
}

export function setFocusedIndex(
  nextIndex, { playSound = true, scrollIntoView = true } = {}) {
  if (focusableElements.length === 0) return;

  const clamped = 
    (nextIndex + focusableElements.length) % focusableElements.length;
  if (clamped === focusedIndex) return;

  if (focusedIndex >= 0 && focusableElements[focusedIndex]) {
    focusableElements[focusedIndex].classList.remove("is-focused");
  }

  focusedIndex = clamped;
  const target = focusableElements[focusedIndex];
  target.classList.add("is-focused");
  target.focus({ preventScroll: true });

  if (scrollIntoView) {
    target.scrollIntoView({ 
      block: "nearest", 
      inline: "nearest", 
      behavior: "smooth" 
    });
  }

  if (playSound) {
    playCursor();
  }
}

function moveFocus(delta) {
  if (focusableElements.length === 0) return;
  if (focusedIndex === -1) {
    setFocusedIndex(0);
    return;
  }
  setFocusedIndex(focusedIndex + delta);
}

function activateFocused() {
  if (focusedIndex >= 0 && focusableElements[focusedIndex]) {
    playSelect();
    focusableElements[focusedIndex].click();
  }
}

function triggerBack() {
  if (onBackHandler) {
    playBack();
    onBackHandler();
    return;
  }

  if (window.location.hash && window.location.hash !== "#/") {
    playBack();
    navigate("/");
  }
}

function handleKeyDown(event) {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  switch (event.key) {
    case "ArrowRight":
    case "ArrowDown":
      if (focusableElements.length > 0) {
        event.preventDefault();
        moveFocus(1);
      }
      break;

    case "ArrowLeft":
    case "ArrowUp":
      if (focusableElements.length > 0) {
        event.preventDefault();
        moveFocus(-1);
      }
      break;

    case "Enter":
      if (focusedIndex >= 0 && 
          document.activeElement !== focusableElements[focusedIndex]) {
        event.preventDefault();
        activateFocused();
      }
      break;

    case "Escape":
      event.preventDefault();
      triggerBack();
      break;
  }
}

function getActiveGamepad() {
  if (typeof navigator === "undefined" || 
      typeof navigator.getGamepads !== "function") {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  for (const pad of pads) {
    if (pad && pad.connected) return pad;
  }
  return null;
}

function pollGamepad(timestamp) {
  const pad = getActiveGamepad();
  const nowConnected = Boolean(pad);

  if (nowConnected !== isGamepadConnected) {
    isGamepadConnected = nowConnected;
    if (typeof onGamepadChangeCallback === "function") {
      onGamepadChangeCallback(isGamepadConnected, pad?.id || "");
    }
  }

  if (pad) {
    // Standard Gamepad mapping:
    // Buttons: 0 = A (Bottom), 1 = B (Right), 
    // 12 = Up, 13 = Down, 14 = Left, 15 = Right
    // Axes: 0 = Left Stick X, 1 = Left Stick Y
    const btnA = Boolean(pad.buttons[0]?.pressed);
    const btnB = Boolean(pad.buttons[1]?.pressed);

    const dpadUp = Boolean(pad.buttons[12]?.pressed);
    const dpadDown = Boolean(pad.buttons[13]?.pressed);
    const dpadLeft = Boolean(pad.buttons[14]?.pressed);
    const dpadRight = Boolean(pad.buttons[15]?.pressed);

    const stickX = pad.axes[0] ?? 0;
    const stickY = pad.axes[1] ?? 0;

    const moveNext = dpadRight || dpadDown || 
      stickX > STICK_DEADZONE || stickY > STICK_DEADZONE;
    const movePrev = dpadLeft || dpadUp || 
      stickX < -STICK_DEADZONE || stickY < -STICK_DEADZONE;

    if ((moveNext || movePrev) && 
        timestamp - lastRepeatTime > REPEAT_DELAY_MS) {
      moveFocus(moveNext ? 1 : -1);
      lastRepeatTime = timestamp;
    }

    // Edge-trigger A and B so holding a button doesn't fire 60 times a second
    if (btnA && !prevButtons.a) {
      activateFocused();
    }
    if (btnB && !prevButtons.b) {
      triggerBack();
    }

    prevButtons = { a: btnA, b: btnB };
  } else {
    prevButtons = { a: false, b: false };
  }

  rafId = window.requestAnimationFrame(pollGamepad);
}

export function initInput({ onGamepadChange } = {}) {
  onGamepadChangeCallback = onGamepadChange || null;
  window.addEventListener("keydown", handleKeyDown);

  if (typeof navigator !== "undefined" && 
      typeof navigator.getGamepads === "function") {
    window.addEventListener("gamepadconnected", (e) => {
      if (!isGamepadConnected) {
        isGamepadConnected = true;
        onGamepadChangeCallback?.(true, e.gamepad?.id || "");
      }
    });

    window.addEventListener("gamepaddisconnected", () => {
      const stillConnected = Boolean(getActiveGamepad());
      if (!stillConnected && isGamepadConnected) {
        isGamepadConnected = false;
        onGamepadChangeCallback?.(false, "");
      }
    });

    if (!rafId) {
      rafId = window.requestAnimationFrame(pollGamepad);
    }
  }
}