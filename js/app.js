import { initRouter, navigate } from "./router.js";
import { getState, setAudioEnabled } from "./state.js";
import { unlockAudio, playSelect, playBack, playError } from "./audio.js";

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
    const enableAudio = !getState().audioEnabled;
    setAudioEnabled(enableAudio);
    audioBtn.setAttribute("aria-pressed", String(enableAudio));
    audioBtn.textContent = enableAudio ? "🔊 SFX: ON" : "🔇 SFX: OFF";

    if (enableAudio) {
      unlockAudio();
      playSelect();
    }
  });

  const clockEl = document.getElementById("hud-clock");
  setInterval(() => {
    clockEl.textContent = getFormattedTime();
  }, 15000);
}

function renderLegend() {
  legendEl.innerHTML = `
    <span class="legend-item"><kbd class="key-badge">Enter / A</kbd> Select</span>
    <span class="legend-item"><kbd class="key-badge">Esc / B</kbd> Back</span>
  `;
}

function renderScreen(html) {
  appViewEl.classList.remove("screen-animate");
  appViewEl.innerHTML = html;

  if (!prefersReducedMotion()) {
    void appViewEl.offsetWidth; // Force reflow so CSS keyframe animation replays
    appViewEl.classList.add("screen-animate");
  }
}

function boot() {
  renderHud();
  renderLegend();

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
          <p>Shell and hash router active. Test routes below:</p>
          <nav style="display: flex; gap: 0.75rem; flex-wrap: wrap; margin-top: 1rem;">
            <a href="#/projects/my-project-01">Project 01</a>
            <a href="#/projects/my-project-02">Project 02</a>
            <a href="#/projects/unknown-slug">Test 404</a>
            <a href="#/profile">Profile</a>
            <a href="#/tech-tree">Tech Tree</a>
            <a href="#/visitor-badges">Visitor Badges</a>
            <a href="#/settings">Settings</a>
            <a href="#/contact">Contact</a>
          </nav>
        </section>
      `,
      "back"
    ),

    projectDetail: (slug) => renderScreen(
      `
        <section>
          <h1>Cartridge: ${slug}</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    "/profile": () =>
      renderScreen(`
        <section>
          <h1>Player Profile</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    "/tech-tree": () =>
      renderScreen(`
        <section>
          <h1>Tech Tree</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    "/visitor-badges": () =>
      renderScreen(`
        <section>
          <h1>Visitor Badges</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    "/settings": () =>
      renderScreen(`
        <section>
          <h1>System Settings</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    "/contact": () =>
      renderScreen(`
        <section>
          <h1>Contact / Quest Hub</h1>
          <p><a href="#/">← Back to Launcher</a></p>
        </section>
      `),

    notFound: (badPath) =>
      renderScreen(`
        <section>
          <h1>Cartridge Not Found (404)</h1>
          <p>No system applet or cartridge exists at <code>${badPath}</code>.</p>
          <p><a href="#/">← Return to Launcher</a></p>
        </section>
      `),
  });
}

boot();
