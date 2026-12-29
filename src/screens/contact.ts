import { getProfile } from "../data.ts";
import { playError, playSelect } from "../audio.ts";
import { showToast } from "../badges.ts";
import {
  escapeHtml,
  normalizeEmail,
  normalizeExternalUrl,
} from "../helpers.ts";
import type { ProfileInfo, ScreenCleanup, ScreenResult } from "../types.ts";

interface ContactQuest {
  id: string;
  icon: string;
  tag: string;
  title: string;
  description: string;
  subject: string;
  body: string;
}

const COPY_FEEDBACK_MS = 2200;

const CONTACT_QUESTS: readonly ContactQuest[] = [
  {
    id: "recruiter-inquiry",
    icon: "💼",
    tag: "MAIN QUEST",
    title: "Recruiter / Role Inquiry",
    description:
      "Reach out about game development roles, engineering interviews, or team opportunities.",
    subject: "Role Inquiry — Portfolio OS",
    body:
      "Hi,\n\nI explored your Portfolio OS and would love to discuss a role with our team.\n\nRole / Team:\nNext steps:",
  },
  {
    id: "gamedev-collab",
    icon: "🎮",
    tag: "CO-OP QUEST",
    title: "Game Dev Collaboration",
    description:
      "Pitch a game jam, indie prototype, tooling idea, or Unity/Godot collaboration.",
    subject: "Game Dev Collaboration — Portfolio OS",
    body:
      "Hi,\n\nI saw your work on Portfolio OS and wanted to chat about collaborating on a project.\n\nProject / Idea:",
  },
  {
    id: "say-hello",
    icon: "💬",
    tag: "SIDE QUEST",
    title: "General Hello",
    description:
      "Ask about a project cartridge, share emulation/dev notes, or just say hi.",
    subject: "Hello from Portfolio OS",
    body: "Hi,\n\nI stopped by your Portfolio OS and wanted to say hello!",
  },
];

function buildMailtoUrl(email: string, subject = "", body = ""): string {
  const params: string[] = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return params.length > 0
    ? `mailto:${email}?${params.join("&")}`
    : `mailto:${email}`;
}

function getSocialMeta(url: string): { label: string; handle: string } {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const cleanPath = parsed.pathname.replace(/\/+$/, "");

    let label = host;
    if (host === "github.com" || host.endsWith(".github.com")) {
      label = "GitHub";
    } else if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      label = "LinkedIn";
    } else if (host === "x.com" || host === "twitter.com") {
      label = "X / Twitter";
    } else if (host === "itch.io" || host.endsWith(".itch.io")) {
      label = "itch.io";
    }

    const handle = cleanPath ? `${host}${cleanPath}` : host;
    return { label, handle };
  } catch {
    return { label: "External Link", handle: url };
  }
}

async function copyTextToClipboard(
  text: string,
  fallbackSourceEl: HTMLElement | null,
): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to selection copy below when clipboard permission is denied.
    }
  }

  if (!fallbackSourceEl || typeof globalThis.getSelection !== "function") {
    return false;
  }

  const selection = globalThis.getSelection();
  if (!selection) return false;

  const range = document.createRange();
  range.selectNodeContents(fallbackSourceEl);
  selection.removeAllRanges();
  selection.addRange(range);

  let copied = false;
  try {
    copied = typeof document.execCommand === "function" &&
      document.execCommand("copy");
  } catch {
    copied = false;
  }

  if (copied) {
    selection.removeAllRanges();
  }
  return copied;
}

function renderQuestCard(quest: ContactQuest, email: string | null): string {
  if (!email) {
    return `
      <article class="quest-card is-disabled" aria-disabled="true">
        <div class="quest-card-head">
          <span class="quest-card-icon" aria-hidden="true">${quest.icon}</span>
          <span class="cartridge-index">${escapeHtml(quest.tag)}</span>
        </div>
        <h3 class="quest-card-title">${escapeHtml(quest.title)}</h3>
        <p class="quest-card-desc">${escapeHtml(quest.description)}</p>
        <span class="quest-card-cta">Email not configured yet</span>
      </article>
    `;
  }

  const mailtoHref = buildMailtoUrl(email, quest.subject, quest.body);
  return `
    <a
      href="${escapeHtml(mailtoHref)}"
      class="quest-card"
      data-focusable
    >
      <div class="quest-card-head">
        <span class="quest-card-icon" aria-hidden="true">${quest.icon}</span>
        <span class="cartridge-index">${escapeHtml(quest.tag)}</span>
      </div>
      <h3 class="quest-card-title">${escapeHtml(quest.title)}</h3>
      <p class="quest-card-desc">${escapeHtml(quest.description)}</p>
      <span class="quest-card-cta">Launch Mail Draft ↗</span>
    </a>
  `;
}

// Route: #/contact
export async function renderContactScreen(): Promise<ScreenResult> {
  const profile = await getProfile();
  const info: ProfileInfo = profile?.info && typeof profile.info === "object"
    ? profile.info
    : {};

  const email = normalizeEmail(profile?.email ?? info.email);

  const rawSocials = Array.isArray(info.socials)
    ? info.socials
    : Array.isArray(profile?.socials)
    ? profile.socials
    : [];

  const socials = Array.from(
    new Set(
      rawSocials
        .map((url) => normalizeExternalUrl(url))
        .filter((url): url is string => url !== null),
    ),
  );

  const emailSection = email
    ? `
      <div class="contact-email-bar">
        <div class="contact-email-meta">
          <code id="contact-email-address" class="contact-email-address">${
      escapeHtml(email)
    }</code>
          <p class="contact-email-note">
            Static, zero-backend comms — copy the address or open your mail client directly.
          </p>
        </div>
        <div class="contact-email-actions" data-focus-group="horizontal">
          <button
            type="button"
            id="contact-copy-btn"
            class="console-btn console-btn--primary contact-copy-btn"
            data-focusable
          >
            📋 Copy Email
          </button>
          <a
            href="${escapeHtml(buildMailtoUrl(email))}"
            class="console-btn"
            data-focusable
          >
            Open Mail App ↗
          </a>
        </div>
      </div>
    `
    : `
      <div class="contact-email-bar">
        <div class="contact-email-meta">
          <code class="contact-email-address">Not configured yet</code>
          <p class="contact-email-note">
            Direct email is not set in profile.json yet. Reach out via the social channels below.
          </p>
        </div>
        <div class="contact-email-actions">
          <span class="console-btn console-btn--disabled" aria-disabled="true">
            Copy Email (Coming Soon)
          </span>
        </div>
      </div>
    `;

  const questsMarkup = CONTACT_QUESTS.map((quest) =>
    renderQuestCard(quest, email)
  ).join("");

  const socialsMarkup = socials.length > 0
    ? `
      <div class="contact-socials-grid" data-focus-group="horizontal">
        ${
      socials
        .map((url) => {
          const { label, handle } = getSocialMeta(url);
          return `
              <a
                href="${escapeHtml(url)}"
                class="social-card"
                target="_blank"
                rel="noopener noreferrer"
                data-focusable
              >
                <div class="social-card-info">
                  <span class="social-card-title">${escapeHtml(label)}</span>
                  <span class="social-card-handle">${escapeHtml(handle)}</span>
                </div>
                <span class="social-card-arrow" aria-hidden="true">↗</span>
              </a>
            `;
        })
        .join("")
    }
      </div>
    `
    : `<p class="detail-description">No social channels configured yet.</p>`;

  const statusLabel = email ? "COMMS ONLINE" : "SOCIALS ONLY";

  const html = `
    <article class="detail-screen" aria-label="Contact and Quest Hub">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>← Back to Launcher</a>
        <span class="cartridge-status">${statusLabel}</span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // QUEST HUB</span>
        <h1 class="detail-title">Contact / Quest Hub</h1>
        <p class="detail-tagline">
          Pick a pre-filled quest draft, copy the direct email, or connect via social channels.
        </p>
      </header>

      <section class="detail-panel" aria-label="Direct Email Channel">
        <h2 class="launcher-section-label">Direct Channel</h2>
        ${emailSection}
      </section>

      <section class="detail-panel" aria-label="Pre-filled Inquiry Quests">
        <h2 class="launcher-section-label">Quest Board</h2>
        <div
          class="contact-quests-grid"
          ${email ? 'data-focus-group="horizontal"' : ""}
        >
          ${questsMarkup}
        </div>
      </section>

      <section class="detail-panel" aria-label="Social Channels">
        <h2 class="launcher-section-label">External Channels</h2>
        ${socialsMarkup}
      </section>
    </article>
  `;

  function onMount(container: Element): ScreenCleanup {
    const copyBtn = container.querySelector<HTMLButtonElement>(
      "#contact-copy-btn",
    );
    const emailEl = container.querySelector<HTMLElement>(
      "#contact-email-address",
    );

    let copyResetTimerId: number | null = null;
    let isCopying = false;

    container.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('a[href^="mailto:"]')) {
        playSelect();
      }
    });

    if (copyBtn && email) {
      copyBtn.addEventListener("click", async () => {
        if (isCopying) return;
        isCopying = true;

        const copied = await copyTextToClipboard(email, emailEl);
        isCopying = false;

        if (!container.isConnected) return;

        if (copied) {
          playSelect();
          copyBtn.classList.add("is-copied");
          copyBtn.textContent = "✓ Copied!";

          showToast({
            eyebrow: "Clipboard",
            title: "Email Copied",
            message: email,
            icon: "📋",
          });

          if (copyResetTimerId !== null) {
            globalThis.clearTimeout(copyResetTimerId);
          }
          copyResetTimerId = globalThis.setTimeout(() => {
            copyResetTimerId = null;
            if (!container.isConnected) return;
            copyBtn.classList.remove("is-copied");
            copyBtn.textContent = "📋 Copy Email";
          }, COPY_FEEDBACK_MS);
        } else {
          playError();
          showToast({
            eyebrow: "Clipboard Unavailable",
            title: "Manual Copy Needed",
            message: "The address above is highlighted — copy it directly.",
            icon: "⚠️",
          });
        }
      });
    }

    return () => {
      if (copyResetTimerId !== null) {
        globalThis.clearTimeout(copyResetTimerId);
        copyResetTimerId = null;
      }
    };
  }

  return { html, onMount };
}
