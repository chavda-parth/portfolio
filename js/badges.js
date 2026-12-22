import { getVisitorBadges, getProjects } from "./data.js";
import {
  getState,
  markFirstBootComplete,
  unlockBadge,
  recordFinalBadgeCondition,
} from "./state.js";
import { playBadge } from "./audio.js";

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_TOAST_DURATION_MS = 4000;
const EXIT_FALLBACK_MS = 260;
const FIRST_BOOT_DELAY_MS = 5000;

const FALLBACK_ICONS = {
  initial_boot: "🕹️",
  projects_inspected: "🗂️",
  audio_enabled: "🔊",
  gamepad_detected: "🎮",
  full_site_discovered: "👑",
};

export const REQUIRED_DISCOVERY_MILESTONES = Object.freeze([
  "projects-all",
  "profile",
  "tech-tree-complete",
  "settings",
  "contact",
]);

const toastQueue = [];
let activeToastCount = 0;

let badgesByCondition = new Map();
let validProjectSlugs = new Set();
let initPromise = null;
let bootTimerId = null;

function isReducedMotionPreferred() {
  return Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

// Falls back when the manifest icon is blank or the literal "placeholder".
export function getBadgeIcon(badge) {
  const rawIcon = typeof badge?.icon === "string" ? badge.icon.trim() : "";
  if (rawIcon && rawIcon.toLowerCase() !== "placeholder") {
    return rawIcon;
  }
  const key = typeof badge?.conditionKey === "string" ? badge.conditionKey.trim() : "";
  return Object.hasOwn(FALLBACK_ICONS, key) ? FALLBACK_ICONS[key] : "🏆";
}

function dismissToast(toastEl, onDone) {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    toastEl.remove();
    onDone();
  };

  if (isReducedMotionPreferred()) {
    finish();
    return;
  }

  toastEl.classList.add("toast--leaving");
  toastEl.addEventListener("animationend", finish, { once: true });
  window.setTimeout(finish, EXIT_FALLBACK_MS);
}

function createToastElement({ eyebrow, title, message, icon }) {
  const toastEl = document.createElement("div");
  toastEl.className = "toast";
  toastEl.setAttribute("role", "status");

  const iconEl = document.createElement("span");
  iconEl.className = "toast-icon";
  iconEl.setAttribute("aria-hidden", "true");
  iconEl.textContent = icon;

  const bodyEl = document.createElement("div");
  bodyEl.className = "toast-body";

  if (eyebrow) {
    const eyebrowEl = document.createElement("span");
    eyebrowEl.className = "toast-eyebrow";
    eyebrowEl.textContent = eyebrow;
    bodyEl.appendChild(eyebrowEl);
  }

  const titleEl = document.createElement("strong");
  titleEl.className = "toast-title";
  titleEl.textContent = title;
  bodyEl.appendChild(titleEl);

  if (message) {
    const messageEl = document.createElement("p");
    messageEl.className = "toast-message";
    messageEl.textContent = message;
    bodyEl.appendChild(messageEl);
  }

  toastEl.append(iconEl, bodyEl);
  return toastEl;
}

function drainToastQueue() {
  const container = document.getElementById("toasts");
  if (!container) {
    toastQueue.length = 0;
    return;
  }

  while (activeToastCount < MAX_VISIBLE_TOASTS && toastQueue.length > 0) {
    const item = toastQueue.shift();
    activeToastCount += 1;

    const toastEl = createToastElement(item);
    container.appendChild(toastEl);

    window.setTimeout(() => {
      dismissToast(toastEl, () => {
        activeToastCount = Math.max(0, activeToastCount - 1);
        drainToastQueue();
      });
    }, item.durationMs);
  }
}

export function showToast({
  title,
  message = "",
  icon = "🏆",
  eyebrow = "Notification",
  durationMs = DEFAULT_TOAST_DURATION_MS,
} = {}) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (!cleanTitle) return;

  const safeDuration =
    typeof durationMs === "number" && durationMs > 0
      ? durationMs
      : DEFAULT_TOAST_DURATION_MS;

  toastQueue.push({
    eyebrow: typeof eyebrow === "string" ? eyebrow.trim() : "",
    title: cleanTitle,
    message: typeof message === "string" ? message.trim() : "",
    icon: typeof icon === "string" && icon.trim() ? icon.trim() : "🏆",
    durationMs: safeDuration,
  });

  drainToastQueue();
}

function unlockByCondition(conditionKey) {
  const badge = badgesByCondition.get(conditionKey);
  if (!badge) return false;

  const newlyUnlocked = unlockBadge(badge.id);
  if (!newlyUnlocked) return false;

  playBadge();
  showToast({
    eyebrow: "Badge Unlocked",
    title: badge.title || badge.id,
    message: badge.description || "",
    icon: getBadgeIcon(badge),
  });

  window.dispatchEvent(
    new CustomEvent("portfolio:badge-unlocked", {
      detail: { badge },
    })
  );

  return true;
}

export function scheduleInitialBootBadge() {
  const bootBadge = badgesByCondition.get("initial_boot");
  if (!bootBadge) return;

  const state = getState();
  if (state.badgesUnlocked.includes(bootBadge.id)) return;

  if (bootTimerId !== null) {
    window.clearTimeout(bootTimerId);
  }

  bootTimerId = window.setTimeout(() => {
    bootTimerId = null;
    markFirstBootComplete();
    unlockByCondition("initial_boot");
  }, FIRST_BOOT_DELAY_MS);
}

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      const [badgesResult, projectsResult] = await Promise.allSettled([
        getVisitorBadges(),
        getProjects(),
      ]);

      if (badgesResult.status !== "fulfilled" ||
            !Array.isArray(badgesResult.value)) {
        throw new Error("Could not initialize visitor badges.");
      }

      const nextBadgeMap = new Map();
      for (const badge of badgesResult.value) {
        if (
          badge &&
          typeof badge.id === "string" &&
          badge.id.trim() &&
          typeof badge.conditionKey === "string" &&
          badge.conditionKey.trim()
        ) {
          nextBadgeMap.set(badge.conditionKey.trim(), badge);
        }
      }
      badgesByCondition = nextBadgeMap;

      if (projectsResult.status === "fulfilled" &&
            Array.isArray(projectsResult.value)) {
        validProjectSlugs = new Set(
          projectsResult.value
            .map((proj) => (
                typeof proj?.slug === "string" ? proj.slug.trim() : ""
            ))
            .filter(Boolean)
        );
      } else {
        validProjectSlugs = new Set();
      }
    })().catch((error) => {
      initPromise = null;
      console.error("Badge engine initialization failed:", error);
      return false;
    });
  }

  const result = await initPromise;
  return result !== false;
}

function evaluateSync() {
  const state = getState();

  if (state.audioEnabled) {
    unlockByCondition("audio_enabled");
  }

  if (validProjectSlugs.size > 0) {
    const inspectedValidCount = state.inspectedProjects.filter((slug) =>
      validProjectSlugs.has(slug)
    ).length;
    const inspectThreshold = Math.min(2, validProjectSlugs.size);

    if (inspectedValidCount >= inspectThreshold) {
      unlockByCondition("projects_inspected");
    }

    if (inspectedValidCount >= validProjectSlugs.size) {
      recordFinalBadgeCondition("projects-all");
    }
  }

  const metSet = new Set(state.finalBadgeConditionsMet);
  const allDiscovered = REQUIRED_DISCOVERY_MILESTONES
    .every((key) => metSet.has(key));
  if (allDiscovered) {
    unlockByCondition("full_site_discovered");
  }
}

export async function initBadges() {
  const ready = await ensureInitialized();
  if (!ready) return false;

  scheduleInitialBootBadge();
  evaluateSync();
  return true;
}

export async function evaluateBadges() {
  const ready = await ensureInitialized();
  if (!ready) return;

  evaluateSync();
}

export async function recordDiscoveryMilestone(milestone) {
  if (!REQUIRED_DISCOVERY_MILESTONES.includes(milestone)) return;

  recordFinalBadgeCondition(milestone);

  const ready = await ensureInitialized();
  if (!ready) return;

  evaluateSync();
}

export async function notifyGamepadConnected() {
  const ready = await ensureInitialized();
  if (!ready) return;

  unlockByCondition("gamepad_detected");
}