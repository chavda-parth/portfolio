import { getProjectsBySlug } from "../data.js";
import { markProjectVisited } from "../state.js";

/**
 * Escapes HTML special characters to prevent markup injection from JSON or URL hashes.
 */
function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Safely decodes URL-encoded hash segments without throwing on malformed '%' sequences.
 */
function safeDecodeSlug(rawSlug = "") {
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

/**
 * Validates and normalizes external URLs (blocks javascript:/data: schemes,
 * and prefixes https:// for bare domains like "github.com/...").
 */
function normalizeExternalUrl(rawUrl = "", { httpsOnly = false } = {}) {
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (httpsOnly && parsed.protocol !== "https:") return null;
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Validates screenshot paths: allows local relative paths ("./..." or "/...",
 * excluding protocol-relative "//") or explicit https: URLs.
 */
function normalizeImageSrc(rawSrc) {
  if (typeof rawSrc !== "string") return null;

  const trimmed = rawSrc.trim();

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

/**
 * Renders the styled "Cartridge Not Found" 404 view for invalid slugs or unknown routes.
 */
export function renderNotFoundScreen(badPath = "") {
  return `
    <section class="error-card" aria-label="Cartridge Not Found">
      <span class="error-code">ERR 404 // CARTRIDGE NOT FOUND</span>
      <h1 class="detail-title">No Cartridge Detected</h1>
      <p class="detail-tagline">
        The system could not locate a project or applet at:
      </p>
      <code class="error-path">${escapeHtml(badPath)}</code>
      <div class="detail-actions" data-focus-group="horizontal">
        <a href="#/" class="console-btn console-btn--primary" data-focusable>
          ← Return to Home Launcher
        </a>
      </div>
    </section>
  `;
}

/**
 * Loads and renders a project detail screen for the given slug.
 * Returns { html, isNotFound } so the router can play the error SFX on 404s.
 */
export async function renderProjectDetailScreen(rawSlug) {
  const slug = safeDecodeSlug(rawSlug);
  const project = await getProjectsBySlug(slug);

  if (!project) {
    return {
      html: renderNotFoundScreen(`/projects/${slug}`),
      isNotFound: true,
    };
  }

  // Record visit so the Home Launcher updates this cartridge from NEW -> PLAYED
  markProjectVisited(project.slug);

  const stackPills = Array.isArray(project.stack)
    ? project.stack
        .map((tech) => `<span class="stack-pill">${escapeHtml(tech)}</span>`)
        .join("")
    : "";

  const screenshots = Array.isArray(project.screenshots)
    ? project.screenshots.map(normalizeImageSrc).filter(Boolean)
    : [];

  const gallerySection =
    screenshots.length > 0
      ? `
        <div class="detail-panel">
          <h2 class="launcher-section-label">Captures</h2>
          <div class="detail-gallery">
            ${screenshots
              .map(
                (src, idx) => `
                  <img
                    class="detail-screenshot"
                    src="${escapeHtml(src)}"
                    alt="${escapeHtml(project.title)} screenshot ${idx + 1}"
                    loading="lazy"
                  />
                `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

  const demoUrl = normalizeExternalUrl(project.demoEmbedUrl, { httpsOnly: true });
  const demoSection = demoUrl
    ? `
      <div class="detail-panel">
        <h2 class="launcher-section-label">Interactive Preview</h2>
        <iframe
          class="detail-demo-frame"
          src="${escapeHtml(demoUrl)}"
          title="${escapeHtml(project.title)} interactive demo"
          sandbox="allow-scripts"
          referrerpolicy="no-referrer"
          loading="lazy"
        ></iframe>
      </div>
    `
    : "";

  const liveUrl = normalizeExternalUrl(project.liveUrl);
  const repoUrl = normalizeExternalUrl(project.repoUrl);

  const actionLinks = [
    liveUrl
      ? `<a href="${escapeHtml(liveUrl)}" class="console-btn console-btn--primary" target="_blank" rel="noopener noreferrer" data-focusable>Launch Live Demo ↗</a>`
      : "",
    repoUrl
      ? `<a href="${escapeHtml(repoUrl)}" class="console-btn" target="_blank" rel="noopener noreferrer" data-focusable>View Repository ↗</a>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const actionsSection = actionLinks
    ? `
      <div class="detail-actions" data-focus-group="horizontal" aria-label="Project Links">
        ${actionLinks}
      </div>
    `
    : "";

  const html = `
    <article class="detail-screen" aria-label="${escapeHtml(project.title)}">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status">PLAYED</span>
      </div>

      <header class="detail-hero">
        <div class="detail-meta">
          <span class="cartridge-index">CARTRIDGE // ${escapeHtml(project.slug)}</span>
        </div>
        <h1 class="detail-title">${escapeHtml(project.title)}</h1>
        <p class="detail-tagline">${escapeHtml(project.tagline)}</p>
        <div class="stack-pills">${stackPills}</div>
      </header>

      <section class="detail-panel">
        <h2 class="launcher-section-label">Overview</h2>
        <p class="detail-description">${escapeHtml(project.description)}</p>
      </section>

      ${gallerySection}
      ${demoSection}
      ${actionsSection}
    </article>
  `;

  return { html, isNotFound: false };
}