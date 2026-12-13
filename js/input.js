// js/input.js
import { playCursor, playSelect, playBack } from "./audio.js";
import { navigate } from "./router.js";

// Each group: { orientation: "horizontal" | "vertical" | "flat", elements: HTMLElement[], lastIndex: number }
let focusGroups = [];
let activeGroupIndex = -1;
let activeItemIndex = -1;
let onBackHandler = null;
let onGamepadChangeCallback = null;

// Gamepad polling state
let rafId = null;
let isGamepadConnected = false;
let lastRepeatTime = 0;
let prevButtons = { a: false, b: false };
const REPEAT_DELAY_MS = 180;
const STICK_DEADZONE = 0.5;

/**
 * Returns the currently focused DOM element, or null if none is active.
 */
function getCurrentElement() {
  return focusGroups[activeGroupIndex]?.elements[activeItemIndex] ?? null;
}

/**
 * Queries [data-focus-group] sections (or falls back to a single flat group)
 * inside the given container so mouse, keyboard, and gamepad share one cursor.
 */
export function refreshFocusables(container = document.getElementById("app-view"), options = {}) {
  getCurrentElement()?.classList.remove("is-focused");

  focusGroups = [];
  activeGroupIndex = -1;
  activeItemIndex = -1;
  onBackHandler = typeof options.onBack === "function" ? options.onBack : null;

  if (!container) return;

  const groupContainers = Array.from(container.querySelectorAll("[data-focus-group]"));

  if (groupContainers.length > 0) {
    for (const groupEl of groupContainers) {
      const elements = Array.from(groupEl.querySelectorAll("[data-focusable]"));
      if (elements.length === 0) continue;

      const orientation =
        groupEl.dataset.focusGroup === "vertical" ? "vertical" : "horizontal";

      focusGroups.push({ orientation, elements, lastIndex: -1 });
    }
  } else {
    // Fallback for simple screens without explicit section wrappers
    const elements = Array.from(container.querySelectorAll("[data-focusable]"));
    if (elements.length > 0) {
      focusGroups.push({ orientation: "flat", elements, lastIndex: -1 });
    }
  }

  // Sync mouse hover with the active console cursor
  focusGroups.forEach((group, gIdx) => {
    group.elements.forEach((el, iIdx) => {
      el.addEventListener("pointerenter", () => {
        if (activeGroupIndex !== gIdx || activeItemIndex !== iIdx) {
          setFocus(gIdx, iIdx, { playSound: false, scrollIntoView: false });
        }
      });
    });
  });

  if (options.autoFocusFirst && focusGroups.length > 0) {
    setFocus(0, 0, { playSound: false, scrollIntoView: false });
  }
}

/**
 * Moves the active console cursor to a specific (groupIndex, itemIndex).
 */
export function setFocus(
  groupIndex,
  itemIndex,
  { playSound = true, scrollIntoView = true } = {}
) {
  const targetGroup = focusGroups[groupIndex];
  if (!targetGroup || targetGroup.elements.length === 0) return;

  const clampedItem = Math.max(0, Math.min(itemIndex, targetGroup.elements.length - 1));
  if (groupIndex === activeGroupIndex && clampedItem === activeItemIndex) return;

  getCurrentElement()?.classList.remove("is-focused");

  activeGroupIndex = groupIndex;
  activeItemIndex = clampedItem;
  targetGroup.lastIndex = clampedItem;

  const targetEl = targetGroup.elements[clampedItem];
  targetEl.classList.add("is-focused");
  targetEl.focus({ preventScroll: true });

  if (scrollIntoView) {
    targetEl.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }

  if (playSound) {
    playCursor();
  }
}

/**
 * Picks which item to land on when hopping between sections:
 * restores the section's last visited item, or aligns with the current column.
 */
function resolveTargetItemIndex(targetGroup, fallbackIndex) {
  if (targetGroup.lastIndex >= 0 && targetGroup.lastIndex < targetGroup.elements.length) {
    return targetGroup.lastIndex;
  }
  return Math.min(fallbackIndex, targetGroup.elements.length - 1);
}

/**
 * Moves focus based on true 2D direction ("up" | "down" | "left" | "right"),
 * wrapping end-to-end both within a section and across sections.
 */
function moveDirection(direction) {
  if (focusGroups.length === 0) return;

  if (activeGroupIndex === -1) {
    setFocus(0, 0);
    return;
  }

  const group = focusGroups[activeGroupIndex];
  const groupCount = focusGroups.length;
  const itemCount = group.elements.length;

  // Fallback for screens without explicit data-focus-group sections
  if (group.orientation === "flat") {
    const delta = direction === "right" || direction === "down" ? 1 : -1;
    const next = (activeItemIndex + delta + itemCount) % itemCount;
    setFocus(activeGroupIndex, next);
    return;
  }

  // Horizontal row (e.g., Cartridge Shelf, Applet Dock):
  // Left/Right wraps within the row; Up/Down wraps across sections.
  if (group.orientation === "horizontal") {
    if (direction === "left") {
      const next = (activeItemIndex - 1 + itemCount) % itemCount;
      setFocus(activeGroupIndex, next);
    } else if (direction === "right") {
      const next = (activeItemIndex + 1) % itemCount;
      setFocus(activeGroupIndex, next);
    } else if ((direction === "up" || direction === "down") && groupCount > 1) {
      const delta = direction === "down" ? 1 : -1;
      const nextGroupIdx = (activeGroupIndex + delta + groupCount) % groupCount;
      const target = focusGroups[nextGroupIdx];
      setFocus(nextGroupIdx, resolveTargetItemIndex(target, activeItemIndex));
    }
    return;
  }

  // Vertical list (e.g., Settings, Contact cards):
  // Up/Down steps through items and wraps across sections (or back to start/end if single section).
  if (group.orientation === "vertical") {
    if (direction === "up") {
      if (activeItemIndex > 0) {
        setFocus(activeGroupIndex, activeItemIndex - 1);
      } else if (groupCount > 1) {
        const prevGroupIdx = (activeGroupIndex - 1 + groupCount) % groupCount;
        const target = focusGroups[prevGroupIdx];
        const targetItem =
          target.orientation === "vertical"
            ? target.elements.length - 1
            : resolveTargetItemIndex(target, 0);
        setFocus(prevGroupIdx, targetItem);
      } else {
        setFocus(activeGroupIndex, itemCount - 1);
      }
    } else if (direction === "down") {
      if (activeItemIndex < itemCount - 1) {
        setFocus(activeGroupIndex, activeItemIndex + 1);
      } else if (groupCount > 1) {
        const nextGroupIdx = (activeGroupIndex + 1) % groupCount;
        const target = focusGroups[nextGroupIdx];
        const targetItem =
          target.orientation === "vertical"
            ? 0
            : resolveTargetItemIndex(target, 0);
        setFocus(nextGroupIdx, targetItem);
      } else {
        setFocus(activeGroupIndex, 0);
      }
    }
  }
}

/**
 * Activates the currently focused element (equivalent to clicking or pressing A).
 */
function activateFocused() {
  const el = getCurrentElement();
  if (el) {
    playSelect();
    el.click();
  }
}

/**
 * Navigates back to the Home Launcher (or runs a screen-specific back handler).
 */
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

/**
 * Handles Arrow keys, Enter, and Escape globally.
 */
function handleKeyDown(event) {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  const keyToDirection = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
  };

  if (keyToDirection[event.key]) {
    if (focusGroups.length > 0) {
      event.preventDefault();
      moveDirection(keyToDirection[event.key]);
    }
    return;
  }

  if (event.key === "Enter") {
    const current = getCurrentElement();
    if (current && document.activeElement !== current) {
      event.preventDefault();
      activateFocused();
    }
  } else if (event.key === "Escape") {
    event.preventDefault();
    triggerBack();
  }
}

/**
 * Safely reads the first connected standard gamepad, returning null if unsupported or unplugged.
 */
function getActiveGamepad() {
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  for (const pad of pads) {
    if (pad && pad.connected) return pad;
  }
  return null;
}

/**
 * Extracts a single dominant direction from D-pad or Left Analog Stick.
 */
function readGamepadDirection(pad) {
  if (pad.buttons[12]?.pressed) return "up";
  if (pad.buttons[13]?.pressed) return "down";
  if (pad.buttons[14]?.pressed) return "left";
  if (pad.buttons[15]?.pressed) return "right";

  const stickX = pad.axes[0] ?? 0;
  const stickY = pad.axes[1] ?? 0;

  if (Math.abs(stickX) > STICK_DEADZONE || Math.abs(stickY) > STICK_DEADZONE) {
    if (Math.abs(stickX) >= Math.abs(stickY)) {
      return stickX > 0 ? "right" : "left";
    }
    return stickY > 0 ? "down" : "up";
  }

  return null;
}

/**
 * Polls connected gamepads at 60fps via requestAnimationFrame.
 */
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
    const btnA = Boolean(pad.buttons[0]?.pressed);
    const btnB = Boolean(pad.buttons[1]?.pressed);
    const direction = readGamepadDirection(pad);

    if (direction && timestamp - lastRepeatTime > REPEAT_DELAY_MS) {
      moveDirection(direction);
      lastRepeatTime = timestamp;
    }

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

/**
 * Initializes global keyboard and Gamepad API listeners once at app boot.
 */
export function initInput({ onGamepadChange } = {}) {
  onGamepadChangeCallback = onGamepadChange || null;
  window.addEventListener("keydown", handleKeyDown);

  if (typeof navigator !== "undefined" && typeof navigator.getGamepads === "function") {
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