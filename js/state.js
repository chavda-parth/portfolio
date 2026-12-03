const DEFAULT_STATE = {
  firstBoot: true,
  inspectedProjects: [],
  audioEnabled: false,
  badgesUnlocked: [],
  finalBadgeConditionsMet: []
};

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

var currentState = storage.get(VISITOR_KEY, structuredClone(DEFAULT_STATE));

function loadState() {
  const visitorState = storage.get(VISITOR_KEY, structuredClone(DEFAULT_STATE));  
  return visitorState;
}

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