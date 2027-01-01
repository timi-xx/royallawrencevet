export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Reads browser-safe Supabase configuration.
 * Prefers NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (sb_publishable_*), with fallback
 * to legacy NEXT_PUBLIC_SUPABASE_ANON_KEY. Never reads server secret keys.
 * Returns null when unconfigured so public pages and guest checkout keep working.
 */
export function getSupabasePublicConfig(
  env: {
    NEXT_PUBLIC_SUPABASE_URL?: string;
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  } = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }
): SupabasePublicConfig | null {
  const rawUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!rawUrl || !publishableKey || !isValidHttpUrl(rawUrl)) {
    return null;
  }

  return {
    url: rawUrl.replace(/\/+$/, ""),
    publishableKey,
  };
}
