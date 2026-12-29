import { playBack, playCursor } from "./audio.ts";
import { navigate } from "./router.ts";

type FocusOrientation = "horizontal" | "vertical" | "flat";
type Direction = "left" | "right" | "up" | "down";

interface FocusGroup {
  orientation: FocusOrientation;
  elements: HTMLElement[];
  lastIndex: number;
}

export interface RefreshFocusablesOptions {
  onBack?: (() => void) | null;
  autoFocusFirst?: boolean;
}

export interface SetFocusOptions {
  playSound?: boolean;
  scrollIntoView?: boolean;
}

export interface InitInputOptions {
  onGamepadChange?: (connected: boolean, padId: string) => void;
}

let focusGroups: FocusGroup[] = [];
let activeGroupIndex = -1;
let activeItemIndex = -1;
let onBackHandler: (() => void) | null = null;
let onGamepadChangeCallback:
  | ((connected: boolean, padId: string) => void)
  | null = null;
let focusListenersController: AbortController | null = null;

let rafId: number | null = null;
let isGamepadConnected = false;
let lastRepeatTime = 0;
let prevButtons = { a: false, b: false };
const REPEAT_DELAY_MS = 180;
const STICK_DEADZONE = 0.5;

function getCurrentElement(): HTMLElement | null {
  return focusGroups[activeGroupIndex]?.elements[activeItemIndex] ?? null;
}

export function refreshFocusables(
  container: Element | null = document.getElementById("app-view"),
  options: RefreshFocusablesOptions = {},
): void {
  getCurrentElement()?.classList.remove("is-focused");

  focusGroups = [];
  activeGroupIndex = -1;
  activeItemIndex = -1;
  onBackHandler = typeof options.onBack === "function" ? options.onBack : null;

  focusListenersController?.abort();
  focusListenersController = null;

  if (!container) return;

  const groupContainers = Array.from(
    container.querySelectorAll<HTMLElement>("[data-focus-group]"),
  );

  if (groupContainers.length > 0) {
    for (const groupEl of groupContainers) {
      const elements = Array.from(
        groupEl.querySelectorAll<HTMLElement>("[data-focusable]"),
      );
      if (elements.length === 0) continue;

      const orientation: FocusOrientation =
        groupEl.dataset.focusGroup === "vertical" ? "vertical" : "horizontal";

      focusGroups.push({ orientation, elements, lastIndex: -1 });
    }
  } else {
    const elements = Array.from(
      container.querySelectorAll<HTMLElement>("[data-focusable]"),
    );
    if (elements.length > 0) {
      focusGroups.push({ orientation: "flat", elements, lastIndex: -1 });
    }
  }

  focusListenersController = new AbortController();
  const { signal } = focusListenersController;

  focusGroups.forEach((group, gIdx) => {
    group.elements.forEach((el, iIdx) => {
      el.addEventListener(
        "pointerenter",
        () => {
          if (activeGroupIndex !== gIdx || activeItemIndex !== iIdx) {
            setFocus(gIdx, iIdx, { playSound: false, scrollIntoView: false });
          }
        },
        { signal },
      );
    });
  });

  if (options.autoFocusFirst && focusGroups.length > 0) {
    setFocus(0, 0, { playSound: false, scrollIntoView: false });
  }
}

export function setFocus(
  groupIndex: number,
  itemIndex: number,
  { playSound = true, scrollIntoView = true }: SetFocusOptions = {},
): void {
  const targetGroup = focusGroups[groupIndex];
  if (!targetGroup || targetGroup.elements.length === 0) return;

  const clampedItem = Math.max(
    0,
    Math.min(itemIndex, targetGroup.elements.length - 1),
  );
  
  const targetElement = targetGroup.elements[clampedItem];
  if (groupIndex === activeGroupIndex && clampedItem === activeItemIndex) {
    if (document.activeElement !== targetElement) {
      targetElement.classList.add("is-focused");
      targetElement.focus({ preventScroll: true });
      if (scrollIntoView) {
        targetElement.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: "smooth",
        });
      }
    }

    return;
  }

  getCurrentElement()?.classList.remove("is-focused");

  activeGroupIndex = groupIndex;
  activeItemIndex = clampedItem;
  targetGroup.lastIndex = clampedItem;

  // const targetEl = targetGroup.elements[clampedItem];
  targetElement.classList.add("is-focused");
  targetElement.focus({ preventScroll: true });

  if (scrollIntoView) {
    targetElement.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }

  if (playSound) {
    playCursor();
  }
}

export function focusElement(
  el: HTMLElement | null,
  options?: SetFocusOptions,
): void {
  if (!el) return;
  for (let groupIndex = 0; groupIndex < focusGroups.length; groupIndex++) {
    const itemIndex = focusGroups[groupIndex].elements.indexOf(el);
    if (itemIndex !== -1) {
      setFocus(groupIndex, itemIndex, options);
      return;
    }
  }
}

function resolveTargetItemIndex(
  targetGroup: FocusGroup,
  fallbackIndex: number,
): number {
  if (
    targetGroup.lastIndex >= 0 &&
    targetGroup.lastIndex < targetGroup.elements.length
  ) {
    return targetGroup.lastIndex;
  }
  return Math.min(fallbackIndex, targetGroup.elements.length - 1);
}

function moveDirection(direction: Direction): void {
  if (focusGroups.length === 0) return;

  if (activeGroupIndex === -1) {
    setFocus(0, 0);
    return;
  }

  const group = focusGroups[activeGroupIndex];
  const groupCount = focusGroups.length;
  const itemCount = group.elements.length;

  if (group.orientation === "flat") {
    const delta = direction === "right" || direction === "down" ? 1 : -1;
    const next = (activeItemIndex + delta + itemCount) % itemCount;
    setFocus(activeGroupIndex, next);
    return;
  }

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

  if (group.orientation === "vertical") {
    if (direction === "up") {
      if (activeItemIndex > 0) {
        setFocus(activeGroupIndex, activeItemIndex - 1);
      } else if (groupCount > 1) {
        const prevGroupIdx = (activeGroupIndex - 1 + groupCount) % groupCount;
        const target = focusGroups[prevGroupIdx];
        const targetItem = target.orientation === "vertical"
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
        const targetItem = target.orientation === "vertical"
          ? 0
          : resolveTargetItemIndex(target, 0);
        setFocus(nextGroupIdx, targetItem);
      } else {
        setFocus(activeGroupIndex, 0);
      }
    }
  }
}

function activateFocused(): void {
  const el = getCurrentElement();
  if (el) {
    el.click();
  }
}

function triggerBack(): void {
  if (onBackHandler) {
    playBack();
    onBackHandler();
    return;
  }

  if (globalThis.location.hash && globalThis.location.hash !== "#/") {
    playBack();
    navigate("/");
  }
}

const KEY_TO_DIRECTION: Partial<Record<string, Direction>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

function handleKeyDown(event: KeyboardEvent): void {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  const direction = KEY_TO_DIRECTION[event.key];
  if (direction) {
    if (focusGroups.length > 0) {
      event.preventDefault();
      moveDirection(direction);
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

function getActiveGamepad(): Gamepad | null {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.getGamepads !== "function"
  ) {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  for (const pad of pads) {
    if (pad && pad.connected) return pad;
  }
  return null;
}

function readGamepadDirection(pad: Gamepad): Direction | null {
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

function pollGamepad(timestamp: number): void {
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

  rafId = globalThis.requestAnimationFrame(pollGamepad);
}

export function initInput({ onGamepadChange }: InitInputOptions = {}): void {
  onGamepadChangeCallback = onGamepadChange || null;
  globalThis.addEventListener("keydown", handleKeyDown);

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.getGamepads === "function"
  ) {
    globalThis.addEventListener("gamepadconnected", (e: GamepadEvent) => {
      if (!isGamepadConnected) {
        isGamepadConnected = true;
        onGamepadChangeCallback?.(true, e.gamepad?.id || "");
      }
    });

    globalThis.addEventListener("gamepaddisconnected", () => {
      const stillConnected = Boolean(getActiveGamepad());
      if (!stillConnected && isGamepadConnected) {
        isGamepadConnected = false;
        onGamepadChangeCallback?.(false, "");
      }
    });

    if (rafId === null) {
      rafId = globalThis.requestAnimationFrame(pollGamepad);
    }
  }
}
