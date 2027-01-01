import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  hasSupabaseAuthCookie,
  verifyCookieSessionFromClient,
} from "@/lib/supabase/auth-cookie";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

/**
 * Creates a server-side Supabase client reading/writing auth session cookies
 * via Next.js `cookies()`. Returns null when public Supabase Auth env vars are
 * not configured so guest checkout and public pages remain usable.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where cookies cannot be mutated directly.
          // Middleware refreshes session cookies on incoming requests instead.
        }
      },
    },
  });
}

/**
 * Verifies the current browser cookie session against Supabase Auth (`getUser()`).
 * Never uses `getSession()` for authorization.
 * - Unconfigured public Auth env vars or no Supabase auth cookie -> returns `null` (guest checkout).
 * - Auth cookie present but expired/invalid -> throws 401 `INVALID_AUTH_SESSION`.
 */
export async function resolveCookieSessionCustomerId(): Promise<string | null> {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  if (!hasSupabaseAuthCookie(allCookies, config.url)) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  return verifyCookieSessionFromClient(allCookies, config.url, () =>
    supabase.auth.getUser()
  );
}
