import { initRouter, navigate } from "./router.js";
import { getState, setAudioEnabled } from "./state.js";
import { unlockAudio, playSelect, playBack, playError } from "./audio.js";
import { initInput, refreshFocusables } from "./input.js";
import { renderHomeScreen } from "./screens/home.js";
import { renderProjectDetailScreen, renderNotFoundScreen } from "./screens/project-detail.js";
import { renderProfileScreen } from "./screens/profile.js";
import { renderTechTreeScreen } from "./screens/tech-tree.js";
import { renderVisitorBadgesScreen } from "./screens/visitor-badges.js";
import { renderSettingsScreen } from "./screens/settings.js";
import {
  initBadges,
  evaluateBadges,
  recordDiscoveryMilestone,
  notifyGamepadConnected
} from "./badges.js";

const hudEl = document.getElementById("hud");
const appViewEl = document.getElementById("app-view");
const legendEl = document.getElementById("legend");

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

export function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

function getFormattedTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function updateGamepadHud(connected, padId = "") {
  const gamepadEl = document.getElementById("hud-gamepad");
  if (!gamepadEl) return;

  if (connected) {
    gamepadEl.textContent = "🎮 Connected";
    gamepadEl.title = padId ? `Controller: ${padId}` : "Controller connected";
    gamepadEl.setAttribute("aria-label", "Gamepad connected");
  } else {
    gamepadEl.textContent = "🎮 Off";
    gamepadEl.title = "No controller connected";
    gamepadEl.setAttribute("aria-label", "Gamepad disconnected");
  }
}

function renderHud() {
  const { audioEnabled } = getState();

  hudEl.innerHTML = `
    <div class="hud-brand">
      <button type="button" class="hud-btn" id="hud-home-btn" aria-label="Return to Home Launcher">
        PORTFOLIO OS
      </button>
    </div>
    <div class="hud-status">
      <span id="hud-gamepad" title="No controller connected" aria-label="Gamepad disconnected">
        🎮 Off
      </span>
      <button type="button" class="hud-btn" id="hud-audio-btn" aria-pressed="${audioEnabled}">
        ${audioEnabled ? "🔊 SFX: ON" : "🔇 SFX: OFF"}
      </button>
      <time id="hud-clock">${getFormattedTime()}</time>
    </div>
  `;

  document.getElementById("hud-home-btn").addEventListener("click", () => {
    if (window.location.hash && window.location.hash !== "#/") {
      playBack();
      navigate("/");
    }
  });

  const audioBtn = document.getElementById("hud-audio-btn");
  const syncAudioHud = () => {
    const enabled = Boolean(getState().audioEnabled);
    audioBtn.setAttribute("aria-pressed", String(enabled));
    audioBtn.textContent = enabled ? "🔊 SFX: ON" : "🔇 SFX: OFF";
  };
  audioBtn.addEventListener("click", () => {
    const nextState = !getState().audioEnabled;
    setAudioEnabled(nextState);
    syncAudioHud();

    window.dispatchEvent(
      new CustomEvent("portfolio:audio-changed", {
        detail: { enabled: nextState }
      })
    );

    if (nextState) {
      unlockAudio();
      playSelect();
      evaluateBadges();
    }
  });

  window.addEventListener("portfolio:audio-changed", syncAudioHud);

  const clockEl = document.getElementById("hud-clock");
  setInterval(() => {
    clockEl.textContent = getFormattedTime();
  }, 15000);
}

function renderLegend() {
  legendEl.innerHTML = `
    <span class="legend-item"><kbd class="key-badge">Arrows / D-Pad</kbd> Move</span>
    <span class="legend-item"><kbd class="key-badge">Enter / A</kbd> Select</span>
    <span class="legend-item"><kbd class="key-badge">Esc / B</kbd> Back</span>
  `;
}

let activeCleanup = null;

function renderScreen(html, onMount = null) {
  if (typeof activeCleanup === "function") {
    activeCleanup();
    activeCleanup = null;
  }

  appViewEl.classList.remove("screen-animate");
  appViewEl.innerHTML = html;

  if (!prefersReducedMotion()) {
    void appViewEl.offsetWidth;
    appViewEl.classList.add("screen-animate");
  }

  if (typeof onMount === "function") {
    const screenRoot = appViewEl.firstElementChild || appViewEl;
    const cleanup = onMount(screenRoot);
    if (typeof cleanup === "function") {
      activeCleanup = cleanup;
    }
  }

  refreshFocusables(appViewEl, { autoFocusFirst: true });
}

function boot() {
  renderHud();
  renderLegend();

  initInput({
    onGamepadChange: (connected, padId) => {
      updateGamepadHud(connected, padId);
      window.dispatchEvent(
        new CustomEvent("portfolio:gamepad-changed", {
          detail: { connected, padId }
        })
      );
      if (connected) {
        notifyGamepadConnected();
      }
    },
  });

  window.addEventListener("portfolio:tech-tree-complete", () => {
    recordDiscoveryMilestone("tech-tree-complete");
  });

  appViewEl.addEventListener("click", (event) => {
    if (event.target.closest('a[target="_blank"][href]')) {
      playSelect();
    }
  });

  initBadges();

  let isInitialLoad = true;
  let activeRenderId = 0;

  async function onRouteRender(contentOrPromise, sound = "select", onAfterRender = null) {
    const renderId = ++activeRenderId;

    let html;
    let onMount = null;
    let isRenderOk = true;
    try {
      const result = await contentOrPromise;
      if (result && typeof result === "object" && "html" in result) {
        html = result.html;
        if (result.isNotFound) {
          sound = "error";
          isRenderOk = false;
        }
        if (typeof result.onMount === "function") onMount = result.onMount;
      } else {
        html = result;
      }
    } catch (error) {
      console.error("Failed to render route:", error);
      html = `
        <section>
          <h1>System Error</h1>
          <p>Could not load this screen.</p>
          <p><a href="#/" data-focusable>← Return to Launcher</a></p>
        </section>
      `;
      sound = "error";
      isRenderOk = false;
    }

    // Discard stale async renders if the user navigated again mid-fetch
    if (renderId !== activeRenderId) return;

    if (!isInitialLoad) {
      if (sound === "error") playError();
      else if (sound === "back") playBack();
      else playSelect();
    }
    isInitialLoad = false;
    renderScreen(html, onMount);

    if (isRenderOk && typeof onAfterRender === "function") {
      onAfterRender();
    }
  }

  initRouter({
    "/": () => onRouteRender(renderHomeScreen(), "back"),

    projectDetail: (slug) =>
      onRouteRender(renderProjectDetailScreen(slug), "select", () => {
        evaluateBadges();
      }),

    "/profile": () =>
      onRouteRender(renderProfileScreen(), "select", () => {
        recordDiscoveryMilestone("profile");
      }),

    "/tech-tree": () => onRouteRender(renderTechTreeScreen()),

    "/visitor-badges": () => onRouteRender(renderVisitorBadgesScreen()),

    "/settings": () =>
      onRouteRender(renderSettingsScreen(), "select", () => {
        recordDiscoveryMilestone("settings");
      }),

    "/contact": () =>
      onRouteRender(
        `
        <section>
          <h1>Contact / Quest Hub</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
        `,
        "select",
        () => {
          recordDiscoveryMilestone("contact");
        }
      ),

    notFound: (badPath) =>
      onRouteRender(renderNotFoundScreen(badPath), "error")
  });
}

boot();