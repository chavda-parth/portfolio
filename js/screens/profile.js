import { getProfile } from "../data.js";
import { getState } from "../state.js";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P1";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Allowlist http/https to block javascript:/data: schemes; bare domains default to https.
function normalizeExternalUrl(rawUrl = "") {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

// Restrict to local paths and HTTPS URLs; reject "//" to prevent protocol-relative redirects.
function normalizeResumeUrl(rawUrl = "") {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("./") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function getSocialLabel(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "github.com" || host.endsWith(".github.com")) return "GitHub";
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "LinkedIn";
    if (host === "x.com" || host === "twitter.com") return "X / Twitter";
    if (host === "itch.io" || host.endsWith(".itch.io")) return "itch.io";
    return host;
  } catch {
    return "Profile Link";
  }
}

function renderPills(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<span class="stack-pill">None listed</span>`;
  }
  return items
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => `<span class="stack-pill">${escapeHtml(item.trim())}</span>`)
    .join("");
}

// Route: #/profile
export async function renderProfileScreen() {
  const profile = await getProfile();
  const state = getState();

  const name = profile?.name || "Player One";
  const role = profile?.role || "Developer";
  const bio = profile?.bio || "";
  const info = profile?.info && typeof profile.info === "object" ? profile.info : {};

  const initials = getInitials(name);
  const humanType = info.humanType || "Explorer";
  const skills = Array.isArray(info.skills) ? info.skills : [];
  const interests = Array.isArray(info.interests) ? info.interests : [];

  const rawSocials = Array.isArray(info.socials)
    ? info.socials
    : Array.isArray(profile?.socials)
      ? profile.socials
      : [];

  const socialButtons = rawSocials
    .map(normalizeExternalUrl)
    .filter(Boolean)
    .map(
      (url) =>
        `<a href="${escapeHtml(url)}" class="console-btn" target="_blank" rel="noopener noreferrer" data-focusable>${escapeHtml(getSocialLabel(url))} ↗</a>`
    )
    .join("");

  const resumeUrl = normalizeResumeUrl(profile?.resumeUrl || info.resumeUrl || "");
  const resumeAction = resumeUrl
    ? `<a href="${escapeHtml(resumeUrl)}" class="console-btn console-btn--primary" download target="_blank" rel="noopener noreferrer" data-focusable>Download Resume ↗</a>`
    : `<span class="console-btn console-btn--disabled" aria-disabled="true">Resume (Coming Soon)</span>`;

  const statRows = [
    { label: "Class", value: role },
    { label: "Archetype", value: humanType },
    { label: "Cartridges Played", value: String(state.inspectedProjects.length) },
    { label: "Badges Unlocked", value: String(state.badgesUnlocked.length) },
  ]
    .map(
      ({ label, value }) => `
        <div class="profile-stat-row">
          <dt class="profile-stat-label">${escapeHtml(label)}</dt>
          <dd class="profile-stat-value">${escapeHtml(value)}</dd>
        </div>
      `
    )
    .join("");

  return `
    <article class="detail-screen" aria-label="Player Profile">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status">PLAYER 01</span>
      </div>

      <header class="detail-hero">
        <div class="profile-header">
          <div class="profile-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
          <div class="profile-identity">
            <span class="cartridge-index">PLAYER PROFILE</span>
            <h1 class="detail-title">${escapeHtml(name)}</h1>
            <p class="detail-tagline">${escapeHtml(role)}</p>
          </div>
        </div>
      </header>

      <section class="detail-panel">
        <h2 class="launcher-section-label">Bio</h2>
        <p class="detail-description">${escapeHtml(bio)}</p>
      </section>

      <div class="profile-grid">
        <section class="detail-panel">
          <h2 class="launcher-section-label">Character Stats</h2>
          <dl class="profile-stat-list">
            ${statRows}
          </dl>
        </section>

        <section class="detail-panel">
          <h2 class="launcher-section-label">Loadout</h2>
          <div class="profile-stat-list">
            <div class="profile-stat-row">
              <span class="profile-stat-label">Skills</span>
              <div class="stack-pills">${renderPills(skills)}</div>
            </div>
            <div class="profile-stat-row">
              <span class="profile-stat-label">Interests</span>
              <div class="stack-pills">${renderPills(interests)}</div>
            </div>
          </div>
        </section>
      </div>

      <div class="detail-actions" data-focus-group="horizontal" aria-label="Profile Links">
        ${resumeAction}
        ${socialButtons}
      </div>
    </article>
  `;
}