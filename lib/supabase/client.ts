import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

/**
 * Creates a browser Supabase client backed by cookies (via @supabase/ssr).
 * Returns null when NEXT_PUBLIC_SUPABASE_URL / publishable key are not configured.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  return createBrowserClient(config.url, config.publishableKey);
}
