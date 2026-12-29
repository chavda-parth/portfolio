import { getTechTree } from "../data.ts";
import { playSelect } from "../audio.ts";
import { escapeHtml } from "../helpers.ts";
import { focusElement } from "../input.ts";
import type { ScreenResult, TechConnection, TechNode } from "../types.ts";

/**
 * Undirected graph (`nodeId -> Set<nodeId>`);
 * drops malformed, self, or unknown-node pairs.
 */
function buildAdjacencyMap(
  nodes: TechNode[],
  connections?: TechConnection[],
): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>();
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
      fromId === toId
    ) {
      continue;
    }
    const fromSet = adjacency.get(fromId);
    const toSet = adjacency.get(toId);
    if (!fromSet || !toSet) continue;

    fromSet.add(toId);
    toSet.add(fromId);
  }

  return adjacency;
}

/**
 * Preserves manifest order;
 * missing or blank categories default to "General".
 */
function groupNodesByCategory(nodes: TechNode[]): Map<string, TechNode[]> {
  const groups = new Map<string, TechNode[]>();
  for (const node of nodes) {
    const category = typeof node.category === "string" && node.category.trim()
      ? node.category.trim()
      : "General";
    const existing = groups.get(category);
    if (existing) {
      existing.push(node);
    } else {
      groups.set(category, [node]);
    }
  }
  return groups;
}

function renderInspectorMarkup(
  node: TechNode | null,
  connectedNodes: TechNode[],
): string {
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

  const connectionsMarkup = connectedNodes.length > 0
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
            `,
      )
      .join("")
    : `<span class="stack-pill">No direct links</span>`;

  return `
    <div class="tech-inspector-header">
      <span class="cartridge-index">${
    escapeHtml(node.category || "Skill")
  }</span>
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
export async function renderTechTreeScreen(): Promise<ScreenResult> {
  const data = await getTechTree();
  const rawNodes = Array.isArray(data?.nodes) ? data.nodes : [];
  const nodes = rawNodes.filter(
    (node): node is TechNode =>
      Boolean(node && typeof node.id === "string" && node.id.trim()),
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

  function onMount(container: Element): void {
    const inspectorEl = container.querySelector<HTMLElement>("#tech-inspector");
    const statusEl = container.querySelector<HTMLElement>(
      "#tech-inspect-status",
    );
    const nodeButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>(".tech-node"),
    );

    let selectedId: string | null = null;
    const inspectedIds = new Set<string>();
    let completeEventSent = false;

    function selectNode(
      nodeId: string,
      { silent = false, focusButton = false } = {},
    ): void {
      const node = nodeMap.get(nodeId);
      if (!node) return;

      const isNewSelection = selectedId !== nodeId;
      selectedId = nodeId;
      inspectedIds.add(nodeId);

      const connectedIds = adjacency.get(nodeId) ?? new Set<string>();
      const connectedNodes = Array.from(connectedIds)
        .map((id) => nodeMap.get(id))
        .filter((item): item is TechNode => item !== undefined);

      for (const btn of nodeButtons) {
        const id = btn.dataset.nodeId ?? "";
        const isSelected = id === nodeId;
        const isConnected = connectedIds.has(id);

        btn.classList.toggle("is-selected", isSelected);
        btn.classList.toggle("is-connected", isConnected);
        btn.classList.toggle("is-dimmed", !isSelected && !isConnected);
        btn.setAttribute("aria-pressed", String(isSelected));

        if (isSelected && focusButton) {
          focusElement(btn, { playSound: false, scrollIntoView: true });
        }
      }

      if (inspectorEl) {
        inspectorEl.innerHTML = renderInspectorMarkup(node, connectedNodes);
      }

      if (statusEl) {
        statusEl.textContent =
          `${inspectedIds.size} / ${nodes.length} INSPECTED`;
      }

      if (!silent && isNewSelection) {
        playSelect();
      }

      if (!completeEventSent && inspectedIds.size === nodes.length) {
        completeEventSent = true;
        globalThis.dispatchEvent(
          new CustomEvent("portfolio:tech-tree-complete"),
        );
      }
    }

    container.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const nodeBtn = target.closest<HTMLButtonElement>(".tech-node");
      if (nodeBtn && container.contains(nodeBtn) && nodeBtn.dataset.nodeId) {
        focusElement(nodeBtn, { playSound: false, scrollIntoView: false });
        selectNode(nodeBtn.dataset.nodeId);
        return;
      }

      const jumpBtn = target.closest<HTMLButtonElement>("[data-jump-node]");
      if (jumpBtn && container.contains(jumpBtn) && jumpBtn.dataset.jumpNode) {
        selectNode(jumpBtn.dataset.jumpNode, { focusButton: true });
      }
    });

    selectNode(nodes[0].id, { silent: true });
  }

  return { html, onMount };
}
