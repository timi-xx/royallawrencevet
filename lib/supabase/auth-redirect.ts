/**
 * Validates post-auth redirect targets so only safe, same-origin relative paths
 * are accepted (prevents open-redirect issues).
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/"
): string {
  if (typeof rawNext !== "string") {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\r") ||
    trimmed.includes("\n") ||
    trimmed.includes("\\")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
