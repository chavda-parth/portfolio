import { getVisitorBadges } from "../data.js";
import { getState } from "../state.js";
import { getBadgeIcon } from "../badges.js";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getUnlockedCount(badges, unlockedIds) {
  const unlockedSet = new Set(unlockedIds);
  return badges.reduce(
    (count, badge) => (unlockedSet.has(badge.id) ? count + 1 : count),
    0
  );
}

function renderBadgeCard(badge, isUnlocked) {
  const stateClass = isUnlocked ? "is-unlocked" : "is-locked";
  const stateLabel = isUnlocked ? "Unlocked" : "Locked";
  const icon = getBadgeIcon(badge);

  return `
    <article
      class="badge-card ${stateClass}"
      data-badge-id="${escapeHtml(badge.id)}"
      data-focusable
      tabindex="0"
    >
      <div class="badge-card-icon" aria-hidden="true">${escapeHtml(icon)}</div>
      <div class="badge-card-body">
        <div class="badge-card-head">
          <h2 class="badge-card-title">${escapeHtml(badge.title || badge.id)}</h2>
          <span class="badge-state-pill">${stateLabel}</span>
        </div>
        <p class="badge-card-desc">
          ${escapeHtml(badge.description || "Explore the portfolio to unlock this badge.")}
        </p>
      </div>
    </article>
  `;
}

// Route: #/visitor-badges
export async function renderVisitorBadgesScreen() {
  const rawBadges = await getVisitorBadges();
  const badges = (Array.isArray(rawBadges) ? rawBadges : [])
    .filter((badge) => badge && typeof badge.id === "string" && badge.id.trim())
    .map((badge) => ({
      ...badge,
      id: badge.id.trim(),
    }));

  if (badges.length === 0) {
    return {
      html: `
        <article class="detail-screen" aria-label="Visitor Badges">
          <div class="detail-topbar" data-focus-group="horizontal">
            <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
            <span class="cartridge-status">0 / 0 UNLOCKED</span>
          </div>
          <section class="detail-panel">
            <h1 class="detail-title">Visitor Badges</h1>
            <p class="detail-description">No visitor badges are configured yet.</p>
          </section>
        </article>
      `,
    };
  }

  const state = getState();
  const unlockedSet = new Set(state.badgesUnlocked);
  const totalCount = badges.length;
  const unlockedCount = getUnlockedCount(badges, state.badgesUnlocked);
  const percent = Math.round((unlockedCount / totalCount) * 100);

  const cardsMarkup = badges
    .map((badge) => renderBadgeCard(badge, unlockedSet.has(badge.id)))
    .join("");

  const html = `
    <article class="detail-screen" aria-label="Visitor Badges">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status" id="badges-status-pill">
          ${unlockedCount} / ${totalCount} UNLOCKED
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // ACHIEVEMENTS</span>
        <h1 class="detail-title">Visitor Badges</h1>
        <p class="detail-tagline">
          Meta-game milestones unlocked locally as you explore Portfolio OS.
        </p>

        <div class="badges-progress-wrap">
          <div class="badges-progress-meta">
            <span id="badges-progress-label">
              ${unlockedCount} of ${totalCount} badges unlocked
            </span>
            <span id="badges-progress-percent">${percent}%</span>
          </div>
          <progress
            id="badges-progress-bar"
            class="badges-progress-bar"
            max="${totalCount}"
            value="${unlockedCount}"
            aria-label="Visitor badge completion"
          ></progress>
        </div>
      </header>

      <section class="badges-grid" data-focus-group="horizontal" aria-label="Badge Collection">
        ${cardsMarkup}
      </section>
    </article>
  `;

  function onMount(container) {
    const statusPillEl = container.querySelector("#badges-status-pill");
    const progressLabelEl = container.querySelector("#badges-progress-label");
    const progressPercentEl = container.querySelector("#badges-progress-percent");
    const progressBarEl = container.querySelector("#badges-progress-bar");
    const cardMap = new Map(
      Array.from(container.querySelectorAll("[data-badge-id]")).map((el) => [
        el.dataset.badgeId,
        el,
      ])
    );

    function syncProgressUI() {
      const currentUnlocked = getState().badgesUnlocked;
      const unlockedLookup = new Set(currentUnlocked);

      for (const [id, cardEl] of cardMap.entries()) {
        const isUnlocked = unlockedLookup.has(id);
        cardEl.classList.toggle("is-unlocked", isUnlocked);
        cardEl.classList.toggle("is-locked", !isUnlocked);

        const pillEl = cardEl.querySelector(".badge-state-pill");
        if (pillEl) {
          pillEl.textContent = isUnlocked ? "Unlocked" : "Locked";
        }
      }

      const nextCount = getUnlockedCount(badges, currentUnlocked);
      const nextPercent = Math.round((nextCount / totalCount) * 100);

      if (statusPillEl) {
        statusPillEl.textContent = `${nextCount} / ${totalCount} UNLOCKED`;
      }
      if (progressLabelEl) {
        progressLabelEl.textContent = `${nextCount} of ${totalCount} badges unlocked`;
      }
      if (progressPercentEl) {
        progressPercentEl.textContent = `${nextPercent}%`;
      }
      if (progressBarEl) {
        progressBarEl.value = nextCount;
      }
    }

    window.addEventListener("portfolio:badge-unlocked", syncProgressUI);

    return () => {
      window.removeEventListener("portfolio:badge-unlocked", syncProgressUI);
    };
  }

  return { html, onMount };
}