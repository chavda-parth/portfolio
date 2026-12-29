import { getProjects } from "../data.ts";
import { getState } from "../state.ts";
import { escapeHtml } from "../helpers.ts";
import type { Project } from "../types.ts";

interface SystemApplet {
  href: string;
  icon: string;
  label: string;
}

const SYSTEM_APPLETS: readonly SystemApplet[] = [
  { href: "#/profile", icon: "👤", label: "Profile" },
  { href: "#/tech-tree", icon: "🌳", label: "Tech Tree" },
  { href: "#/visitor-badges", icon: "🏆", label: "Badges" },
  { href: "#/settings", icon: "⚙️", label: "Settings" },
  { href: "#/contact", icon: "✉️", label: "Contact" },
];

function renderCartridgeCard(
  project: Project,
  index: number,
  visitedSlugs: string[],
): string {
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

export async function renderHomeScreen(): Promise<string> {
  const { inspectedProjects = [] } = getState();

  let shelfContent = "";
  try {
    const projects = await getProjects();
    if (Array.isArray(projects) && projects.length > 0) {
      shelfContent = projects
        .map((project, idx) =>
          renderCartridgeCard(project, idx, inspectedProjects)
        )
        .join("");
    } else {
      shelfContent =
        `<p class="cartridge-tagline">No cartridges inserted yet.</p>`;
    }
  } catch (error) {
    console.error("Failed to load projects for Home Launcher:", error);
    shelfContent =
      `<p class="cartridge-tagline">Could not load project cartridges.</p>`;
  }

  const appletsMarkup = SYSTEM_APPLETS.map(
    (applet) => `
      <a href="${applet.href}" class="applet-btn" data-focusable>
        <span class="applet-icon" aria-hidden="true">${applet.icon}</span>
        <span class="applet-label">${applet.label}</span>
      </a>
    `,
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
