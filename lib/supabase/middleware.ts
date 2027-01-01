import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

/**
 * Refreshes cookie-based Supabase Auth sessions on incoming requests using
 * `supabase.auth.getUser()` so Server Components and Route Handlers receive
 * up-to-date tokens. Safely no-ops when public Supabase Auth env vars are unset.
 */
export async function updateSupabaseSession(
  request: NextRequest
): Promise<NextResponse> {
  const config = getSupabasePublicConfig();
  if (!config) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Do not place unrelated logic between createServerClient and getUser().
  // Always call getUser() (never getSession()) to verify session authenticity.
  await supabase.auth.getUser();

  return supabaseResponse;
}
