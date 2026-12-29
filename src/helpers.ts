export function escapeHtml(value: unknown = ""): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Allowlist http/https to block javascript:/data: schemes; bare domains default to https.
export function normalizeExternalUrl(
  rawUrl: unknown = "",
  { httpsOnly = false }: { httpsOnly?: boolean } = {},
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (httpsOnly && parsed.protocol !== "https:") return null;
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function normalizeLocalUrl(rawUrl?: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith("./") ||
    (trimmed.startsWith("/") &&
      !trimmed.startsWith("//") &&
      !trimmed.startsWith("/\\"))
  ) {
    try {
      const resolved = new URL(trimmed, globalThis.location.origin);
      return resolved.origin === globalThis.location.origin
        ? `${resolved.pathname}${resolved.search}${resolved.hash}`
        : null;
    } catch {
      return null;
    }
  }

  return null;
}

export function normalizeLocalOrHttpsUrl(rawUrl?: unknown): string | null {
  const localUrl = normalizeLocalUrl(rawUrl);
  if (localUrl) return localUrl;

  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

const EMAIL_LOCAL_RE = /^[a-zA-Z0-9.!$%'*+=^_{|}~-]+$/;
const EMAIL_LABEL_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const EMAIL_TLD_RE = /^(?:[a-zA-Z]{2,}|xn--[a-zA-Z0-9-]{2,})$/;

// Validates a plain email address and rejects query/header injection characters.
export function normalizeEmail(rawEmail?: unknown): string | null {
  if (typeof rawEmail !== "string") return null;
  const trimmed = rawEmail.trim();
  if (!trimmed || trimmed.length > 254) return null;

  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0 || atIndex > 64 || atIndex !== trimmed.lastIndexOf("@")) {
    return null;
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  if (
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !EMAIL_LOCAL_RE.test(local)
  ) {
    return null;
  }

  const labels = domain.split(".");
  if (
    labels.length < 2 ||
    labels.some((label) => !EMAIL_LABEL_RE.test(label)) ||
    !EMAIL_TLD_RE.test(labels[labels.length - 1])
  ) {
    return null;
  }

  return trimmed;
}
