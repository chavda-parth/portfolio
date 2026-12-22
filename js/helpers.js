export function normalizeLocalOrHttpsUrl(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("./") || (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\"))) {
    try {
      const resolved = new URL(trimmed, window.location.origin);
      return resolved.origin === window.location.origin ? `${resolved.pathname}${resolved.search}${resolved.hash}` : null;
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}
