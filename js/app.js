// js/app.js
import { initRouter, navigate } from "./router.js";
import { getState, setAudioEnabled } from "./state.js";
import { unlockAudio, playSelect, playBack, playError } from "./audio.js";
import { initInput, refreshFocusables } from "./input.js";

const hudEl = document.getElementById("hud");
const appViewEl = document.getElementById("app-view");
const legendEl = document.getElementById("legend");

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

/**
 * Returns true when the visitor has enabled "Reduce Motion" in their OS settings.
 */
export function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

/**
 * Formats the current local time like a console status bar (e.g., "07:31 AM").
 */
function getFormattedTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Updates the top HUD controller status badge when a gamepad connects or disconnects.
 */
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

/**
 * Renders the persistent top HUD and binds its interactive controls.
 */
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
  audioBtn.addEventListener("click", () => {
    const nextState = !getState().audioEnabled;
    setAudioEnabled(nextState);
    audioBtn.setAttribute("aria-pressed", String(nextState));
    audioBtn.textContent = nextState ? "🔊 SFX: ON" : "🔇 SFX: OFF";

    if (nextState) {
      unlockAudio();
      playSelect();
    }
  });

  const clockEl = document.getElementById("hud-clock");
  setInterval(() => {
    clockEl.textContent = getFormattedTime();
  }, 15000);
}

/**
 * Renders the persistent bottom controller/keyboard prompt bar.
 */
function renderLegend() {
  legendEl.innerHTML = `
    <span class="legend-item"><kbd class="key-badge">Arrows / D-Pad</kbd> Move</span>
    <span class="legend-item"><kbd class="key-badge">Enter / A</kbd> Select</span>
    <span class="legend-item"><kbd class="key-badge">Esc / B</kbd> Back</span>
  `;
}

/**
 * Swaps screen content inside <main id="app-view">, restarts entrance animation,
 * and registers all [data-focusable] targets for keyboard/gamepad navigation.
 */
function renderScreen(html) {
  appViewEl.classList.remove("screen-animate");
  appViewEl.innerHTML = html;

  if (!prefersReducedMotion()) {
    void appViewEl.offsetWidth;
    appViewEl.classList.add("screen-animate");
  }

  refreshFocusables(appViewEl, { autoFocusFirst: true });
}

/**
 * Bootstraps the Console OS shell, unified input layer, and client-side hash router.
 */
function boot() {
  renderHud();
  renderLegend();

  initInput({
    onGamepadChange: (connected, padId) => {
      updateGamepadHud(connected, padId);
    },
  });

  let isInitialLoad = true;

  function onRouteRender(html, sound = "select") {
    if (!isInitialLoad) {
      if (sound === "error") playError();
      else if (sound === "back") playBack();
      else playSelect();
    }
    isInitialLoad = false;
    renderScreen(html);
  }

  initRouter({
    "/": () =>
      onRouteRender(
        `
        <section>
          <h1>Home Launcher</h1>
          <p>Shell, audio hooks, and unified input active. Test routes below:</p>
          <nav class="launcher-nav">
            <a href="#/projects/my-project-01" data-focusable>Project 01</a>
            <a href="#/projects/my-project-02" data-focusable>Project 02</a>
            <a href="#/projects/unknown-slug" data-focusable>Test 404</a>
            <a href="#/profile" data-focusable>Profile</a>
            <a href="#/tech-tree" data-focusable>Tech Tree</a>
            <a href="#/visitor-badges" data-focusable>Visitor Badges</a>
            <a href="#/settings" data-focusable>Settings</a>
            <a href="#/contact" data-focusable>Contact</a>
          </nav>
        </section>
      `,
        "back"
      ),

    projectDetail: (slug) =>
      onRouteRender(`
        <section>
          <h1>Cartridge: ${slug}</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    "/profile": () =>
      onRouteRender(`
        <section>
          <h1>Player Profile</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    "/tech-tree": () =>
      onRouteRender(`
        <section>
          <h1>Tech Tree</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    "/visitor-badges": () =>
      onRouteRender(`
        <section>
          <h1>Visitor Badges</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    "/settings": () =>
      onRouteRender(`
        <section>
          <h1>System Settings</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    "/contact": () =>
      onRouteRender(`
        <section>
          <h1>Contact / Quest Hub</h1>
          <p><a href="#/" data-focusable>← Back to Launcher</a></p>
        </section>
      `),

    notFound: (badPath) =>
      onRouteRender(
        `
        <section>
          <h1>Cartridge Not Found (404)</h1>
          <p>No system applet or cartridge exists at <code>${badPath}</code>.</p>
          <p><a href="#/" data-focusable>← Return to Launcher</a></p>
        </section>
      `,
        "error"
      ),
  });
}

boot();