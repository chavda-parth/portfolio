const DEFAULT_STATE = {
  firstBoot: true,
  inspectedProjects: [],
  audioEnabled: false,
  badgesUnlocked: [],
  finalBadgeConditionsMet: []
};

function sanitizeState(raw) {
  const base = structuredClone(DEFAULT_STATE);

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  const stringArray = (value, fallback) => 
    Array.isArray(value) 
      ? value.filter((item) => typeof item === "string") 
      : fallback;

  return {
    firstBoot: typeof raw.firstBoot === "boolean" ? raw.firstBoot : base.firstBoot,
    inspectedProjects: stringArray(raw.inspectedProjects, base.inspectedProjects),
    audioEnabled: typeof raw.audioEnabled === "boolean" ? raw.audioEnabled : base.audioEnabled,
    badgesUnlocked: stringArray(raw.badgesUnlocked, base.badgesUnlocked),
    finalBadgeConditionsMet: stringArray(raw.finalBadgeConditionsMet, base.finalBadgeConditionsMet)
  }
}

const VISITOR_KEY = "portfolio_visitor_state";

const storage = {
  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      console.error(`Failed to save "${key}" to localStorage`, error);
      return false;
    }
  },

  get(key, fallback = null) {
    try {
      const item = localStorage.getItem(key);
      return item != null ? JSON.parse(item) : fallback
    } catch (error) {
      console.error(`Failed to read "${key}" from localstorage`, error);
      return fallback;
    }
  },

  reset(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove "${key}" from localstorage`, error);
    }

    this.set(key, structuredClone(DEFAULT_STATE));
    currentState = structuredClone(DEFAULT_STATE);
  }
}

function loadState() {
  const raw = storage.get(VISITOR_KEY, null);
  return sanitizeState(raw);
}

let currentState = loadState();

function saveState(value) {
  try {
    if (value != null) {
      currentState = value;
      storage.set(VISITOR_KEY, value);
      return true;
    }
  } catch (error) {
    console.error('Failed to save state.', error);
    return false;
  }
}

export function getState() {
  if (currentState == null) {
    currentState = loadState();
  }
  
  return currentState;
}

export function setAudioEnabled(value) {
  getState().audioEnabled = value;
  return saveState(currentState);
}

export function markProjectVisited(slug) {
  const visitorState = getState();

  if (!visitorState.inspectedProjects.includes(slug)) {
    visitorState.inspectedProjects.push(slug);
    return saveState(visitorState);
  }
}

export function unlockBadge(id) {
  const visitorState = getState();

  if (!visitorState.badgesUnlocked.includes(id)) {
    visitorState.badgesUnlocked.push(id);

    if (saveState(visitorState)) {
      return true;
    }

    return false;
  }
}

export function resetProgress() {
  storage.reset(VISITOR_KEY);
}