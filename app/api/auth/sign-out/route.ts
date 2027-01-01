import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseAuthCookieName } from "@/lib/supabase/auth-cookie";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  const config = getSupabasePublicConfig();
  const cookieStore = await cookies();
  const existingCookies = cookieStore.getAll();

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    // Ignore errors from already-expired or corrupted cookies so sign-out
    // always clears stale browser session cookies cleanly.
    await supabase.auth.signOut().catch(() => null);
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  if (config) {
    for (const cookie of existingCookies) {
      if (isSupabaseAuthCookieName(cookie.name, config.url)) {
        response.cookies.set(cookie.name, "", {
          path: "/",
          maxAge: 0,
          expires: new Date(0),
          sameSite: "lax",
        });
      }
    }
  }

  return response;
}
