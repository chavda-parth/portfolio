import { getProjects } from "../data.js";
import { getState } from "../state.js";

const SYSTEM_APPLETS = [
  { href: "#/profile", icon: "👤", label: "Profile" },
  { href: "#/tech-tree", icon: "🌳", label: "Tech Tree" },
  { href: "#/visitor-badges", icon: "🏆", label: "Badges" },
  { href: "#/settings", icon: "⚙️", label: "Settings" },
  { href: "#/contact", icon: "✉️", label: "Contact" },
];

/**
 * Escapes HTML special characters so JSON strings like "C#" or "<tag>" render safely.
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
 * Builds the HTML markup for a single project cartridge card.
 */
function renderCartridgeCard(project, index, visitedSlugs) {
  const numberLabel = String(index + 1).padStart(2, "0");
  const isVisited = visitedSlugs.includes(project.slug);
  const statusLabel = isVisited ? "PLAYED" : "NEW";

  const stackPills = Array.isArray(project.stack)
    ? project.stack
        .map((tech) => `<span class="stack-pill">${escapeHtml(tech)}</span>`)
        .join("")
    : "";

  return `
    <a
      href="#/projects/${encodeURIComponent(project.slug)}"
      class="cartridge-card"
      data-focusable
    >
      <div class="cartridge-art">
        <span class="cartridge-index">CART ${numberLabel}</span>
        <span class="cartridge-status">${statusLabel}</span>
      </div>
      <div class="cartridge-body">
        <h2 class="cartridge-title">${escapeHtml(project.title)}</h2>
        <p class="cartridge-tagline">${escapeHtml(project.tagline)}</p>
        <div class="stack-pills">${stackPills}</div>
      </div>
    </a>
  `;
}

/**
 * Renders the Home Launcher: horizontal project cartridge shelf + bottom System Applet dock.
 */
export async function renderHomeScreen() {
  const { inspectedProjects = [] } = getState();

  let shelfContent = "";
  try {
    const projects = await getProjects();
    if (Array.isArray(projects) && projects.length > 0) {
      shelfContent = projects
        .map((project, idx) => renderCartridgeCard(project, idx, inspectedProjects))
        .join("");
    } else {
      shelfContent = `<p class="cartridge-tagline">No cartridges inserted yet.</p>`;
    }
  } catch (error) {
    console.error("Failed to load projects for Home Launcher:", error);
    shelfContent = `<p class="cartridge-tagline">Could not load project cartridges.</p>`;
  }

  const appletsMarkup = SYSTEM_APPLETS.map(
    (applet) => `
      <a href="${applet.href}" class="applet-btn" data-focusable>
        <span class="applet-icon" aria-hidden="true">${applet.icon}</span>
        <span class="applet-label">${applet.label}</span>
      </a>
    `
  ).join("");

  return `
    <section class="home-launcher" aria-label="Home Launcher">
      <div>
        <h1 class="launcher-section-label">Inserted Cartridges</h1>
        <div class="cartridge-shelf" role="list" data-focus-group="horizontal">
          ${shelfContent}
        </div>
      </div>

      <nav class="applet-dock" aria-label="System Applets" data-focus-group="horizontal">
        ${appletsMarkup}
      </nav>
    </section>
  `;
}