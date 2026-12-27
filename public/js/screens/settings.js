import {
  getState,
  setAudioEnabled,
  resetProgress,
  wasLastSavePersisted,
} from "../state.js";
import { unlockAudio, playSelect, playBack } from "../audio.js";
import {
  evaluateBadges,
  scheduleInitialBootBadge,
  showToast,
} from "../badges.js";
import { refreshFocusables, focusElement } from "../input.js";
import { escapeHtml } from "../helpers.js";

function getReducedMotionQuery() {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
}

function isLocalStorageWritable() {
  try {
    const probeKey = "__portfolio_storage_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

function getStorageStatus() {
  const persistent = wasLastSavePersisted() && isLocalStorageWritable();
  return persistent
    ? { label: "Persistent", variant: "active" }
    : { label: "Session Only", variant: "warn" };
}

const DISCONNECTED_GAMEPAD_STATUS = {
  label: "Not Detected",
  variant: "muted",
  title: "Connect a controller and press any button to activate."
};

function formatConnectedGamepad(padId = "") {
  return {
    label: "Connected",
    variant: "active",
    title: padId ? `Controller: ${padId}` : "Controller connected",
  };
}

function getGamepadStatus() {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.getGamepads !== "function"
  ) {
    return {
      label: "Unsupported",
      variant: "muted",
      title: "Gamepad API is unavailable in this browser",
    };
  }

  try {
    const pads = navigator.getGamepads();
    if (pads) {
      for (const pad of pads) {
        if (pad && pad.connected) {
          return formatConnectedGamepad(pad.id);
        }
      }
    }
  } catch {
    return {
      label: "Unavailable",
      variant: "warn",
      title: "Gamepad access is restricted in this context",
    };
  }

  return DISCONNECTED_GAMEPAD_STATUS;
}

function formatProgressSummary(state) {
  const projectsCount = state.inspectedProjects.length;
  const badgesCount = state.badgesUnlocked.length;
  const projectLabel = projectsCount === 1 ? "project" : "projects";
  const badgeLabel = badgesCount === 1 ? "badge" : "badges";
  return `${projectsCount} ${projectLabel} inspected · ${badgesCount} ${badgeLabel} unlocked`;
}

function applyPillState(el, label, variant = "muted", title = "") {
  if (!el) return;
  el.textContent = label;
  el.classList.toggle("settings-pill--active", variant === "active");
  el.classList.toggle("settings-pill--warn", variant === "warn");
  if (title) {
    el.title = title;
  } else {
    el.removeAttribute("title");
  }
}

// Route: #/settings
export function renderSettingsScreen() {
  const state = getState();
  const audioEnabled = Boolean(state.audioEnabled);
  const reducedMotion = Boolean(getReducedMotionQuery()?.matches);
  const storageStatus = getStorageStatus();
  const gamepadStatus = getGamepadStatus();

  const html = `
    <article class="detail-screen" aria-label="System Settings">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status" id="settings-progress-pill">
          ${escapeHtml(formatProgressSummary(state))}
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // PREFERENCES</span>
        <h1 class="detail-title">System Settings</h1>
        <p class="detail-tagline">
          Configure audio feedback, inspect live environment status, or wipe local save data.
        </p>
      </header>

      <div class="settings-grid">
        <section class="detail-panel" aria-label="Audio Preferences">
          <h2 class="launcher-section-label">Audio</h2>
          <div class="settings-row" data-focus-group="horizontal">
            <div class="settings-row-info">
              <span class="settings-row-title">UI Sound Effects</span>
              <span class="settings-row-desc">
                Starts muted by default. Toggling on enables menu blips and badge chimes.
              </span>
            </div>
            <button
              type="button"
              id="settings-audio-btn"
              class="console-btn${audioEnabled ? " console-btn--primary" : ""}"
              aria-pressed="${audioEnabled}"
              data-focusable
            >
              ${audioEnabled ? "🔊 SFX: ON" : "🔇 SFX: OFF"}
            </button>
          </div>
        </section>

        <section class="detail-panel" aria-label="System Diagnostics">
          <h2 class="launcher-section-label">System Status</h2>
          <dl class="settings-status-list">
            <div class="settings-status-row">
              <dt class="settings-status-label">Sound Effects</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-audio-status"
                  class="settings-pill${audioEnabled ? " settings-pill--active" : ""}"
                >
                  ${audioEnabled ? "Active" : "Muted"}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Motion Mode</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-motion-status"
                  class="settings-pill${reducedMotion ? " settings-pill--active" : ""}"
                >
                  ${reducedMotion ? "Reduced" : "Standard"}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Controller</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-gamepad-status"
                  class="settings-pill${gamepadStatus.variant === "active" ? " settings-pill--active" : gamepadStatus.variant === "warn" ? " settings-pill--warn" : ""}"
                  title="${escapeHtml(gamepadStatus.title)}"
                >
                  ${escapeHtml(gamepadStatus.label)}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Save Storage</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-storage-status"
                  class="settings-pill${storageStatus.variant === "active" ? " settings-pill--active" : " settings-pill--warn"}"
                >
                  ${escapeHtml(storageStatus.label)}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section
        class="detail-panel settings-danger-panel"
        aria-label="Save Data Management"
        data-focus-group="horizontal"
      >
        <h2 class="launcher-section-label">Save Data</h2>
        <div class="settings-row">
          <div class="settings-row-info">
            <span class="settings-row-title">Reset Visitor Progress</span>
            <span class="settings-row-desc" id="settings-reset-summary">
              Clears inspected cartridges, unlocked badges, discovery milestones, and resets SFX to OFF.
            </span>
          </div>
          <button
            type="button"
            id="settings-reset-trigger"
            class="console-btn console-btn--danger"
            data-focusable
          >
            Reset Save Data
          </button>
        </div>

        <div
          id="settings-confirm-box"
          class="settings-confirm-box"
          role="region"
          aria-labelledby="settings-confirm-msg"
          hidden
        >
          <p id="settings-confirm-msg" class="settings-confirm-text">
            Erase all local Portfolio OS progress? This resets badges, visited projects, and audio preferences.
          </p>
          <div class="settings-confirm-actions">
            <button
              type="button"
              id="settings-cancel-reset"
              class="console-btn"
              aria-describedby="settings-confirm-msg"
            >
              Cancel
            </button>
            <button
              type="button"
              id="settings-confirm-reset"
              class="console-btn console-btn--danger"
              aria-describedby="settings-confirm-msg"
            >
              Yes, Reset Everything
            </button>
          </div>
        </div>
      </section>
    </article>
  `;

  function onMount(container) {
    const appViewEl = document.getElementById("app-view");
    const audioBtn = container.querySelector("#settings-audio-btn");
    const audioStatusEl = container.querySelector("#settings-audio-status");
    const motionStatusEl = container.querySelector("#settings-motion-status");
    const gamepadStatusEl = container.querySelector("#settings-gamepad-status");
    const storageStatusEl = container.querySelector("#settings-storage-status");
    const progressPillEl = container.querySelector("#settings-progress-pill");

    const resetTriggerBtn = container.querySelector("#settings-reset-trigger");
    const confirmBox = container.querySelector("#settings-confirm-box");
    const cancelResetBtn = container.querySelector("#settings-cancel-reset");
    const confirmResetBtn = container.querySelector("#settings-confirm-reset");

    const reducedMotionQuery = getReducedMotionQuery();
    let isConfirmOpen = false;

    function syncAudioUI() {
      const enabled = Boolean(getState().audioEnabled);
      if (audioBtn) {
        audioBtn.setAttribute("aria-pressed", String(enabled));
        audioBtn.textContent = enabled ? "🔊 SFX: ON" : "🔇 SFX: OFF";
        audioBtn.classList.toggle("console-btn--primary", enabled);
      }
      applyPillState(
        audioStatusEl,
        enabled ? "Active" : "Muted",
        enabled ? "active" : "muted"
      );
    }

    function syncMotionUI() {
      const reduced = Boolean(reducedMotionQuery?.matches);
      applyPillState(
        motionStatusEl,
        reduced ? "Reduced" : "Standard",
        reduced ? "active" : "muted"
      );
    }

    function syncGamepadUI(event) {
      let status;

      if (typeof event?.detail?.connected === "boolean") {
        if (event.detail.connected) {
          status = formatConnectedGamepad(event.detail.padId);
        } else {
          status = DISCONNECTED_GAMEPAD_STATUS;
        }
      } else {
        status = getGamepadStatus();
      }

      applyPillState(
        gamepadStatusEl, 
        status.label, 
        status.variant, 
        status.title
      );
    }

    function applyStorageStatus(persistent) {
      applyPillState(
        storageStatusEl,
        persistent ? "Persistent" : "Session Only",
        persistent ? "active" : "warn"
      )
    }

    function handleStorageChanged(event) {
      const persistent = typeof event?.detail?.persistent === "boolean"
                            ? event.detail.persistent
                            : wasLastSavePersisted();
      
                            applyStorageStatus(persistent);
    }

    function syncProgressSummary() {
      if (progressPillEl) {
        progressPillEl.textContent = formatProgressSummary(getState());
      }
    }

    function openConfirm() {
      if (isConfirmOpen || !container.isConnected) return;
      isConfirmOpen = true;

      if (resetTriggerBtn) {
        resetTriggerBtn.hidden = true;
        resetTriggerBtn.removeAttribute("data-focusable");
      }
      if (confirmBox) {
        confirmBox.hidden = false;
      }
      cancelResetBtn?.setAttribute("data-focusable", "");
      confirmResetBtn?.setAttribute("data-focusable", "");

      refreshFocusables(appViewEl, {
        onBack: () => closeConfirm({ playSound: false, focusTrigger: true }),
      });
      focusElement(cancelResetBtn, { playSound: false });
    }

    function closeConfirm({ playSound = false, focusTrigger = false } = {}) {
      if (!isConfirmOpen || !container.isConnected) return;
      isConfirmOpen = false;

      if (playSound) {
        playBack();
      }

      if (confirmBox) {
        confirmBox.hidden = true;
      }
      cancelResetBtn?.removeAttribute("data-focusable");
      confirmResetBtn?.removeAttribute("data-focusable");
      if (resetTriggerBtn) {
        resetTriggerBtn.hidden = false;
        resetTriggerBtn.setAttribute("data-focusable", "");
      }

      refreshFocusables(appViewEl);
      if (focusTrigger) {
        focusElement(resetTriggerBtn, { playSound: false });
      }
    }

    audioBtn?.addEventListener("click", () => {
      const nextEnabled = !getState().audioEnabled;
      setAudioEnabled(nextEnabled);

      window.dispatchEvent(
        new CustomEvent("portfolio:audio-changed", {
          detail: { enabled: nextEnabled },
        })
      );

      if (nextEnabled) {
        unlockAudio();
        playSelect();
        evaluateBadges();
      }
    });

    resetTriggerBtn?.addEventListener("click", () => {
      playSelect();
      openConfirm();
    });

    cancelResetBtn?.addEventListener("click", () => {
      closeConfirm({ playSound: true, focusTrigger: true });
    });

    confirmResetBtn?.addEventListener("click", () => {
      const persisted = resetProgress();
      scheduleInitialBootBadge();
      closeConfirm({ playSound: false, focusTrigger: true });

      applyStorageStatus(persisted);
      syncProgressSummary();

      window.dispatchEvent(
        new CustomEvent("portfolio:audio-changed", {
          detail: { enabled: false },
        })
      );

      showToast({
        eyebrow: "System Reset",
        title: "Visitor Progress Cleared",
        message: persisted
          ? "Local save data has been restored to defaults."
          : "Session progress cleared (local storage unavailable).",
        icon: "🧹",
      });
    });

    window.addEventListener("portfolio:storage-changed", handleStorageChanged);
    window.addEventListener("portfolio:audio-changed", syncAudioUI);
    window.addEventListener("portfolio:badge-unlocked", syncProgressSummary);
    window.addEventListener("portfolio:gamepad-changed", syncGamepadUI);
    reducedMotionQuery?.addEventListener?.("change", syncMotionUI);

    return () => {
      window.removeEventListener(
        "portfolio:storage-changed", handleStorageChanged
      );
      window.removeEventListener("portfolio:audio-changed", syncAudioUI);
      window.removeEventListener("portfolio:badge-unlocked", syncProgressSummary);
      window.removeEventListener("portfolio:gamepad-changed", syncGamepadUI);
      reducedMotionQuery?.removeEventListener?.("change", syncMotionUI);
    };
  }

  return { html, onMount };
}