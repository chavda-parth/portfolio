import { getProjects, getVisitorBadges } from "./data.ts";
import {
  getState,
  markFirstBootComplete,
  recordFinalBadgeCondition,
  unlockBadge,
} from "./state.ts";
import { playBadge } from "./audio.ts";
import type { BadgeUnlockedDetail, VisitorBadge } from "./types.ts";

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_TOAST_DURATION_MS = 4000;
const EXIT_FALLBACK_MS = 260;
const FIRST_BOOT_DELAY_MS = 5000;

const FALLBACK_ICONS: Record<string, string> = {
  initial_boot: "🕹️",
  projects_inspected: "🗂️",
  audio_enabled: "🔊",
  gamepad_detected: "🎮",
  full_site_discovered: "👑",
};

export const REQUIRED_DISCOVERY_MILESTONES = Object.freeze(
  [
    "projects-all",
    "profile",
    "tech-tree-complete",
    "settings",
    "contact",
  ] as const,
);

export type DiscoveryMilestone = (typeof REQUIRED_DISCOVERY_MILESTONES)[number];

interface ToastItem {
  eyebrow: string;
  title: string;
  message: string;
  icon: string;
  durationMs: number;
}

export interface ShowToastOptions {
  title?: string;
  message?: string;
  icon?: string;
  eyebrow?: string;
  durationMs?: number;
}

const toastQueue: ToastItem[] = [];
let activeToastCount = 0;

let badgesByCondition = new Map<string, VisitorBadge>();
let validProjectSlugs = new Set<string>();
let initPromise: Promise<boolean> | null = null;
let bootTimerId: number | null = null;

function isReducedMotionPreferred(): boolean {
  return Boolean(
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
}

// Falls back when the manifest icon is blank or the literal "placeholder".
export function getBadgeIcon(badge?: VisitorBadge | null): string {
  const rawIcon = typeof badge?.icon === "string" ? badge.icon.trim() : "";
  if (rawIcon && rawIcon.toLowerCase() !== "placeholder") {
    return rawIcon;
  }
  const key = typeof badge?.conditionKey === "string"
    ? badge.conditionKey.trim()
    : "";
  return Object.hasOwn(FALLBACK_ICONS, key) ? FALLBACK_ICONS[key] : "🏆";
}

function dismissToast(toastEl: HTMLElement, onDone: () => void): void {
  let finished = false;
  const finish = (): void => {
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
  globalThis.setTimeout(finish, EXIT_FALLBACK_MS);
}

function createToastElement({
  eyebrow,
  title,
  message,
  icon,
}: ToastItem): HTMLElement {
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

function drainToastQueue(): void {
  const container = document.getElementById("toasts");
  if (!container) {
    toastQueue.length = 0;
    return;
  }

  while (activeToastCount < MAX_VISIBLE_TOASTS && toastQueue.length > 0) {
    const item = toastQueue.shift();
    if (!item) break;
    activeToastCount += 1;

    const toastEl = createToastElement(item);
    container.appendChild(toastEl);

    globalThis.setTimeout(() => {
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
}: ShowToastOptions = {}): void {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (!cleanTitle) return;

  const safeDuration = typeof durationMs === "number" && durationMs > 0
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

function unlockByCondition(conditionKey: string): boolean {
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

  globalThis.dispatchEvent(
    new CustomEvent<BadgeUnlockedDetail>("portfolio:badge-unlocked", {
      detail: { badge },
    }),
  );

  return true;
}

export function scheduleInitialBootBadge(): void {
  const bootBadge = badgesByCondition.get("initial_boot");
  if (!bootBadge) return;

  const state = getState();
  if (state.badgesUnlocked.includes(bootBadge.id)) return;

  if (bootTimerId !== null) {
    globalThis.clearTimeout(bootTimerId);
  }

  bootTimerId = globalThis.setTimeout(() => {
    bootTimerId = null;
    markFirstBootComplete();
    unlockByCondition("initial_boot");
  }, FIRST_BOOT_DELAY_MS);
}

async function ensureInitialized(): Promise<boolean> {
  if (!initPromise) {
    initPromise = (async (): Promise<boolean> => {
      const [badgesResult, projectsResult] = await Promise.allSettled([
        getVisitorBadges(),
        getProjects(),
      ]);

      if (
        badgesResult.status !== "fulfilled" ||
        !Array.isArray(badgesResult.value)
      ) {
        throw new Error("Could not initialize visitor badges.");
      }

      const nextBadgeMap = new Map<string, VisitorBadge>();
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

      if (
        projectsResult.status === "fulfilled" &&
        Array.isArray(projectsResult.value)
      ) {
        validProjectSlugs = new Set(
          projectsResult.value
            .map((
              proj,
            ) => (typeof proj?.slug === "string" ? proj.slug.trim() : ""))
            .filter(Boolean),
        );
      } else {
        validProjectSlugs = new Set();
      }

      return true;
    })().catch((error) => {
      initPromise = null;
      console.error("Badge engine initialization failed:", error);
      return false;
    });
  }

  return await initPromise;
}

function evaluateSync(): void {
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
  const allDiscovered = REQUIRED_DISCOVERY_MILESTONES.every((key) =>
    metSet.has(key)
  );
  if (allDiscovered) {
    unlockByCondition("full_site_discovered");
  }
}

export async function initBadges(): Promise<boolean> {
  const ready = await ensureInitialized();
  if (!ready) return false;

  scheduleInitialBootBadge();
  evaluateSync();
  return true;
}

export async function evaluateBadges(): Promise<void> {
  const ready = await ensureInitialized();
  if (!ready) return;

  evaluateSync();
}

export async function recordDiscoveryMilestone(
  milestone: DiscoveryMilestone,
): Promise<void> {
  if (
    !(REQUIRED_DISCOVERY_MILESTONES as readonly string[]).includes(milestone)
  ) {
    return;
  }

  recordFinalBadgeCondition(milestone);

  const ready = await ensureInitialized();
  if (!ready) return;

  evaluateSync();
}

export async function notifyGamepadConnected(): Promise<void> {
  const ready = await ensureInitialized();
  if (!ready) return;

  unlockByCondition("gamepad_detected");
}
