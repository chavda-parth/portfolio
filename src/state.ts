export interface VisitorState {
  firstBoot: boolean;
  inspectedProjects: string[];
  audioEnabled: boolean;
  badgesUnlocked: string[];
  finalBadgeConditionsMet: string[];
}

export interface StorageChangedDetail {
  persistent: boolean;
}

type StringArrayKey =
  | "inspectedProjects"
  | "badgesUnlocked"
  | "finalBadgeConditionsMet";

const DEFAULT_STATE: VisitorState = {
  firstBoot: true,
  inspectedProjects: [],
  audioEnabled: false,
  badgesUnlocked: [],
  finalBadgeConditionsMet: [],
};

function stringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
  }

  return fallback;
}

function sanitizeState(raw: unknown): VisitorState {
  const base = structuredClone(DEFAULT_STATE);

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  const record = raw as Record<string, unknown>;

  return {
    firstBoot: typeof record.firstBoot === "boolean"
      ? record.firstBoot
      : base.firstBoot,
    inspectedProjects: stringArray(
      record.inspectedProjects,
      base.inspectedProjects,
    ),
    audioEnabled: typeof record.audioEnabled === "boolean"
      ? record.audioEnabled
      : base.audioEnabled,
    badgesUnlocked: stringArray(record.badgesUnlocked, base.badgesUnlocked),
    finalBadgeConditionsMet: stringArray(
      record.finalBadgeConditionsMet,
      base.finalBadgeConditionsMet,
    ),
  };
}

const VISITOR_KEY = "portfolio_visitor_state";

const storage = {
  set(key: string, value: unknown): boolean {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      console.error(`Failed to save "${key}" to localStorage`, error);
      return false;
    }
  },

  get(key: string, fallback: unknown = null): unknown {
    try {
      const item = localStorage.getItem(key);
      return item != null ? JSON.parse(item) : fallback;
    } catch (error) {
      console.error(`Failed to read "${key}" from localstorage`, error);
      return fallback;
    }
  },

  reset(key: string): boolean {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove "${key}" from localstorage`, error);
    }

    currentState = structuredClone(DEFAULT_STATE);
    return setLastSavePersisted(this.set(key, currentState));
  },
};

function loadState(): VisitorState {
  const raw = storage.get(VISITOR_KEY, null);
  return sanitizeState(raw);
}

let currentState: VisitorState = loadState();
let lastSavePersisted = true;

function setLastSavePersisted(persisted: boolean): boolean {
  const next = Boolean(persisted);
  if (lastSavePersisted === next) return next;
  lastSavePersisted = next;
  globalThis.dispatchEvent(
    new CustomEvent<StorageChangedDetail>("portfolio:storage-changed", {
      detail: { persistent: next },
    }),
  );
  return next;
}

function saveState(value: VisitorState): boolean {
  currentState = value;
  return setLastSavePersisted(storage.set(VISITOR_KEY, value));
}

export function getState(): VisitorState {
  return currentState;
}

export function wasLastSavePersisted(): boolean {
  return lastSavePersisted;
}

// Mutators below return true if in-memory state changed;
// check wasLastSavePersisted() for storage status.
export function setAudioEnabled(value: boolean): boolean {
  const visitorState = getState();
  const next = Boolean(value);
  if (visitorState.audioEnabled === next) return false;

  visitorState.audioEnabled = next;
  saveState(visitorState);
  return true;
}

export function markFirstBootComplete(): boolean {
  const visitorState = getState();
  if (!visitorState.firstBoot) return false;

  visitorState.firstBoot = false;
  saveState(visitorState);
  return true;
}

function addUniqueItem(key: StringArrayKey, value: string): boolean {
  if (typeof value !== "string") return false;
  const normalized = value.trim();
  if (!normalized) return false;

  const visitorState = getState();
  const list = visitorState[key];
  if (!Array.isArray(list) || list.includes(normalized)) return false;

  list.push(normalized);
  saveState(visitorState);
  return true;
}

export function markProjectVisited(slug: string): boolean {
  return addUniqueItem("inspectedProjects", slug);
}

export function unlockBadge(id: string): boolean {
  return addUniqueItem("badgesUnlocked", id);
}

export function recordFinalBadgeCondition(conditionKey: string): boolean {
  return addUniqueItem("finalBadgeConditionsMet", conditionKey);
}

// Resets in-memory state to defaults and
// returns whether clearing/saving localStorage succeeded.
export function resetProgress(): boolean {
  return storage.reset(VISITOR_KEY);
}
