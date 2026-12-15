import { getTechTree } from "../data.js";
import { playSelect } from "../audio.js";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** 
 * Undirected graph (`nodeId -> Set<nodeId>`); 
 * drops malformed, self, or unknown-node pairs. 
 */
function buildAdjacencyMap(nodes, connections) {
  const adjacency = new Map();
  for (const node of nodes) {
    adjacency.set(node.id, new Set());
  }

  if (!Array.isArray(connections)) return adjacency;

  for (const pair of connections) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [fromId, toId] = pair;
    if (
      typeof fromId !== "string" ||
      typeof toId !== "string" ||
      fromId === toId ||
      !adjacency.has(fromId) ||
      !adjacency.has(toId)
    ) {
      continue;
    }
    adjacency.get(fromId).add(toId);
    adjacency.get(toId).add(fromId);
  }

  return adjacency;
}

/** 
 * Preserves manifest order; 
 * missing or blank categories default to "General".
 */
function groupNodesByCategory(nodes) {
  const groups = new Map();
  for (const node of nodes) {
    const category =
      typeof node.category === "string" && node.category.trim()
        ? node.category.trim()
        : "General";
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category).push(node);
  }
  return groups;
}

function renderInspectorMarkup(node, connectedNodes) {
  if (!node) {
    return `
      <div class="tech-inspector-header">
        <span class="cartridge-index">NODE INSPECTOR</span>
        <h2 class="tech-inspector-title">Select a Skill</h2>
      </div>
      <p class="detail-description">
        Pick any node in the tree to view notes and highlight connected tools.
      </p>
    `;
  }

  const connectionsMarkup =
    connectedNodes.length > 0
      ? connectedNodes
          .map(
            (linked) => `
              <button
                type="button"
                class="tech-link-btn"
                data-jump-node="${escapeHtml(linked.id)}"
              >
                ${escapeHtml(linked.label)} →
              </button>
            `
          )
          .join("")
      : `<span class="stack-pill">No direct links</span>`;

  return `
    <div class="tech-inspector-header">
      <span class="cartridge-index">${escapeHtml(node.category || "Skill")}</span>
      <h2 class="tech-inspector-title">${escapeHtml(node.label)}</h2>
    </div>
    <p class="detail-description">
      ${escapeHtml(node.notes || "No additional notes recorded for this node.")}
    </p>
    <div>
      <h3 class="launcher-section-label">
        Connected Skills (${connectedNodes.length})
      </h3>
      <div class="tech-connections-list">
        ${connectionsMarkup}
      </div>
    </div>
  `;
}

 /** 
  * Screen module for `#/tech-tree`; returns `{ html }` or `{ html, onMount }`. 
  */
export async function renderTechTreeScreen() {
  const data = await getTechTree();
  const rawNodes = Array.isArray(data?.nodes) ? data.nodes : [];
  const nodes = rawNodes.filter(
    (node) => node && typeof node.id === "string" && node.id.trim()
  );

  if (nodes.length === 0) {
    return {
      html: `
        <article class="detail-screen" aria-label="Tech Tree">
          <div class="detail-topbar" data-focus-group="horizontal">
            <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
            <span class="cartridge-status">0 NODES</span>
          </div>
          <section class="detail-panel">
            <h1 class="detail-title">Tech Tree</h1>
            <p class="detail-description">No skill nodes are configured yet.</p>
          </section>
        </article>
      `,
    };
  }

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const adjacency = buildAdjacencyMap(nodes, data?.connections);
  const categories = groupNodesByCategory(nodes);

  const tiersMarkup = Array.from(categories.entries())
    .map(([category, categoryNodes]) => {
      const buttons = categoryNodes
        .map((node) => {
          const linkCount = adjacency.get(node.id)?.size ?? 0;
          const linkLabel = linkCount === 1 ? "1 link" : `${linkCount} links`;
          return `
            <button
              type="button"
              class="tech-node"
              data-node-id="${escapeHtml(node.id)}"
              data-focusable
              aria-pressed="false"
            >
              <span class="tech-node-label">${escapeHtml(node.label)}</span>
              <span class="tech-node-meta">${escapeHtml(linkLabel)}</span>
            </button>
          `;
        })
        .join("");

      return `
        <section class="detail-panel" aria-label="${escapeHtml(category)}">
          <h2 class="launcher-section-label">${escapeHtml(category)}</h2>
          <div class="tech-node-row" data-focus-group="horizontal">
            ${buttons}
          </div>
        </section>
      `;
    })
    .join("");

  const html = `
    <article class="detail-screen" aria-label="Interactive Tech Tree">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status" id="tech-inspect-status">
          1 / ${nodes.length} INSPECTED
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // SKILL GRAPH</span>
        <h1 class="detail-title">Tech Tree</h1>
        <p class="detail-tagline">
          Select a node to inspect notes and highlight connected languages and engines.
        </p>
        <div class="tech-legend" aria-hidden="true">
          <span class="tech-legend-item">
            <span class="tech-dot tech-dot--selected"></span> Selected
          </span>
          <span class="tech-legend-item">
            <span class="tech-dot tech-dot--connected"></span> Connected
          </span>
          <span class="tech-legend-item">
            <span class="tech-dot"></span> Other
          </span>
        </div>
      </header>

      <div class="tech-tree-layout">
        <div class="tech-tiers">
          ${tiersMarkup}
        </div>

        <aside
          class="detail-panel tech-inspector"
          id="tech-inspector"
          aria-live="polite"
        >
          ${renderInspectorMarkup(null, [])}
        </aside>
      </div>
    </article>
  `;

  function onMount(container) {
    const inspectorEl = container.querySelector("#tech-inspector");
    const statusEl = container.querySelector("#tech-inspect-status");
    const nodeButtons = Array.from(container.querySelectorAll(".tech-node"));

    let selectedId = null;
    const inspectedIds = new Set();
    let completeEventSent = false;

    function selectNode(nodeId, { silent = false, focusButton = false } = {}) {
      const node = nodeMap.get(nodeId);
      if (!node) return;

      const isNewSelection = selectedId !== nodeId;
      selectedId = nodeId;
      inspectedIds.add(nodeId);

      const connectedIds = adjacency.get(nodeId) ?? new Set();
      const connectedNodes = Array.from(connectedIds)
        .map((id) => nodeMap.get(id))
        .filter(Boolean);

      for (const btn of nodeButtons) {
        const id = btn.dataset.nodeId;
        const isSelected = id === nodeId;
        const isConnected = connectedIds.has(id);

        btn.classList.toggle("is-selected", isSelected);
        btn.classList.toggle("is-connected", isConnected);
        btn.classList.toggle("is-dimmed", !isSelected && !isConnected);
        btn.setAttribute("aria-pressed", String(isSelected));

        if (isSelected && focusButton) {
          btn.focus({ preventScroll: true });
          btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }

      if (inspectorEl) {
        inspectorEl.innerHTML = renderInspectorMarkup(node, connectedNodes);
      }

      if (statusEl) {
        statusEl.textContent = `${inspectedIds.size} / ${nodes.length} INSPECTED`;
      }

      if (!silent && isNewSelection) {
        playSelect();
      }

      if (!completeEventSent && inspectedIds.size === nodes.length) {
        completeEventSent = true;
        window.dispatchEvent(new CustomEvent("portfolio:tech-tree-complete"));
      }
    }

    container.addEventListener("click", (event) => {
      const nodeBtn = event.target.closest(".tech-node");
      if (nodeBtn && container.contains(nodeBtn)) {
        selectNode(nodeBtn.dataset.nodeId);
        return;
      }

      const jumpBtn = event.target.closest("[data-jump-node]");
      if (jumpBtn && container.contains(jumpBtn)) {
        selectNode(jumpBtn.dataset.jumpNode, { focusButton: true });
      }
    });

    selectNode(nodes[0].id, { silent: true });
  }

  return { html, onMount };
}