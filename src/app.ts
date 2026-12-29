import { initRouter, navigate } from "./router.ts";
import { getState, setAudioEnabled } from "./state.ts";
import { playBack, playError, playSelect, unlockAudio } from "./audio.ts";
import { initInput, refreshFocusables } from "./input.ts";
import { renderHomeScreen } from "./screens/home.ts";
import {
  renderNotFoundScreen,
  renderProjectDetailScreen,
} from "./screens/project-detail.ts";
import { renderProfileScreen } from "./screens/profile.ts";
import { renderTechTreeScreen } from "./screens/tech-tree.ts";
import { renderVisitorBadgesScreen } from "./screens/visitor-badges.ts";
import { renderSettingsScreen } from "./screens/settings.ts";
import {
  evaluateBadges,
  initBadges,
  notifyGamepadConnected,
  recordDiscoveryMilestone,
} from "./badges.ts";
import type {
  AudioChangedDetail,
  GamepadChangedDetail,
  ScreenCleanup,
  ScreenContent,
} from "./types.ts";

type RouteSound = "select" | "back" | "error";

function requireElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required mount element "#${id}".`);
  }
  return el;
}

const hudEl = requireElement("hud");
const appViewEl = requireElement("app-view");
const legendEl = requireElement("legend");

const reducedMotionQuery = globalThis.matchMedia(
  "(prefers-reduced-motion: reduce)",
);

export function prefersReducedMotion(): boolean {
  return reducedMotionQuery.matches;
}

function getFormattedTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function updateGamepadHud(connected: boolean, padId = ""): void {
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

function renderHud(): void {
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

  document.getElementById("hud-home-btn")?.addEventListener("click", () => {
    if (globalThis.location.hash && globalThis.location.hash !== "#/") {
      playBack();
      navigate("/");
    }
  });

  const audioBtn = document.getElementById("hud-audio-btn");
  if (audioBtn) {
    const syncAudioHud = (): void => {
      const enabled = Boolean(getState().audioEnabled);
      audioBtn.setAttribute("aria-pressed", String(enabled));
      audioBtn.textContent = enabled ? "🔊 SFX: ON" : "🔇 SFX: OFF";
    };

    audioBtn.addEventListener("click", () => {
      const nextState = !getState().audioEnabled;
      setAudioEnabled(nextState);

      globalThis.dispatchEvent(
        new CustomEvent<AudioChangedDetail>("portfolio:audio-changed", {
          detail: { enabled: nextState },
        }),
      );

      if (nextState) {
        unlockAudio();
        playSelect();
        evaluateBadges();
      }
    });

    globalThis.addEventListener("portfolio:audio-changed", syncAudioHud);
  }

  const clockEl = document.getElementById("hud-clock");
  if (clockEl) {
    globalThis.setInterval(() => {
      clockEl.textContent = getFormattedTime();
    }, 15000);
  }
}

function renderLegend(): void {
  legendEl.innerHTML = `
    <span class="legend-item"><kbd class="key-badge">Arrows / D-Pad</kbd> Move</span>
    <span class="legend-item"><kbd class="key-badge">Enter / A</kbd> Select</span>
    <span class="legend-item"><kbd class="key-badge">Esc / B</kbd> Back</span>
  `;
}

let activeCleanup: ScreenCleanup | null = null;

function renderScreen(
  html: string,
  onMount: ((container: Element) => ScreenCleanup | void) | null = null,
): void {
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

function boot(): void {
  renderHud();
  renderLegend();

  initInput({
    onGamepadChange: (connected, padId) => {
      updateGamepadHud(connected, padId);
      globalThis.dispatchEvent(
        new CustomEvent<GamepadChangedDetail>("portfolio:gamepad-changed", {
          detail: { connected, padId },
        }),
      );
      if (connected) {
        notifyGamepadConnected();
      }
    },
  });

  globalThis.addEventListener("portfolio:tech-tree-complete", () => {
    recordDiscoveryMilestone("tech-tree-complete");
  });

  appViewEl.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('a[target="_blank"][href]')) {
      playSelect();
    }
  });

  initBadges();

  let isInitialLoad = true;
  let activeRenderId = 0;

  async function onRouteRender(
    contentOrPromise: ScreenContent | Promise<ScreenContent>,
    sound: RouteSound = "select",
    onAfterRender: (() => void) | null = null,
  ): Promise<void> {
    const renderId = ++activeRenderId;

    let html: string;
    let onMount: ((container: Element) => ScreenCleanup | void) | null = null;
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
        },
      ),

    notFound: (badPath) =>
      onRouteRender(renderNotFoundScreen(badPath), "error"),
  });
}

boot();
