import { CheckoutError } from "@/lib/server/checkout-config";
import { extractVerifiedUserId } from "@/lib/server/supabase-auth";

/**
 * Helpers for detecting and clearing `@supabase/ssr` auth cookies by project ref.
 * Note: Presence of a cookie only tells the server that a client attempted to send
 * a session — it is NEVER treated as authentication without `supabase.auth.getUser()`.
 */
export function getSupabaseAuthCookiePrefix(supabaseUrl: string): string | null {
  try {
    const hostname = new URL(supabaseUrl).hostname;
    const projectRef = hostname.split(".")[0]?.trim();
    if (!projectRef) {
      return null;
    }
    return `sb-${projectRef}-auth-token`;
  } catch {
    return null;
  }
}

export function isSupabaseAuthCookieName(
  cookieName: string,
  supabaseUrl: string
): boolean {
  const prefix = getSupabaseAuthCookiePrefix(supabaseUrl);
  if (!prefix) {
    return false;
  }

  if (cookieName === prefix) {
    return true;
  }

  const chunkPrefix = `${prefix}.`;
  if (!cookieName.startsWith(chunkPrefix)) {
    return false;
  }

  const suffix = cookieName.slice(chunkPrefix.length);
  return /^\d+$/.test(suffix);
}

export function hasSupabaseAuthCookie(
  cookies: ReadonlyArray<{ name: string; value: string }>,
  supabaseUrl: string
): boolean {
  return cookies.some(
    (cookie) =>
      cookie.value.trim().length > 0 &&
      isSupabaseAuthCookieName(cookie.name, supabaseUrl)
  );
}

/**
 * Pure verifier helper so cookie-session rejection logic can be unit tested
 * without Next.js `cookies()`.
 *
 * - No Supabase auth cookie present -> returns `null` (genuinely signed-out guest checkout).
 * - Supabase auth cookie present + valid non-anonymous user -> returns verified UUID.
 * - Supabase auth cookie present + anonymous user -> returns `null` (guest checkout).
 * - Supabase auth cookie present + 5xx auth failure -> throws 502 `AUTH_VERIFICATION_FAILED`.
 * - Supabase auth cookie present + expired/invalid/revoked/malformed session ->
 *   throws 401 `INVALID_AUTH_SESSION` instead of silently creating a guest order.
 */
export async function verifyCookieSessionFromClient(
  allCookies: ReadonlyArray<{ name: string; value: string }>,
  supabaseUrl: string,
  getUser: () => Promise<{
    data: { user: { id?: unknown; is_anonymous?: unknown } | null };
    error: { status?: number; message?: string } | null;
  }>
): Promise<string | null> {
  if (!hasSupabaseAuthCookie(allCookies, supabaseUrl)) {
    return null;
  }

  let result: {
    data: { user: { id?: unknown; is_anonymous?: unknown } | null };
    error: { status?: number; message?: string } | null;
  };
  try {
    result = await getUser();
  } catch (error) {
    throw new CheckoutError(
      502,
      "AUTH_VERIFICATION_FAILED",
      "Unable to verify your session right now. Please try again.",
      error
    );
  }

  if (result.error) {
    const isServerFailure =
      typeof result.error.status === "number" && result.error.status >= 500;
    if (isServerFailure) {
      throw new CheckoutError(
        502,
        "AUTH_VERIFICATION_FAILED",
        "Unable to verify your session right now. Please try again."
      );
    }

    throw new CheckoutError(
      401,
      "INVALID_AUTH_SESSION",
      "Your session has expired or is invalid. Please sign in again, or continue as a guest."
    );
  }

  if (!result.data.user) {
    throw new CheckoutError(
      401,
      "INVALID_AUTH_SESSION",
      "Your session has expired or is invalid. Please sign in again, or continue as a guest."
    );
  }

  if (result.data.user.is_anonymous === true) {
    return null;
  }

  const verifiedId = extractVerifiedUserId(result.data.user);
  if (!verifiedId) {
    throw new CheckoutError(
      401,
      "INVALID_AUTH_SESSION",
      "Your session has expired or is invalid. Please sign in again, or continue as a guest."
    );
  }

  return verifiedId;
}
