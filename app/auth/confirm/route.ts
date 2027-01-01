import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/supabase/auth-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
]);

function buildRedirect(request: NextRequest, targetPath: string): NextResponse {
  const url = new URL(targetPath, request.url);
  return NextResponse.redirect(url, { status: 303 });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const code = searchParams.get("code");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return buildRedirect(request, "/sign-in?error=auth_unavailable");
  }

  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: rawType as EmailOtpType,
      token_hash: tokenHash,
    });

    if (!error) {
      return buildRedirect(request, nextPath);
    }

    return buildRedirect(request, "/sign-in?error=confirmation_failed");
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return buildRedirect(request, nextPath);
    }

    return buildRedirect(request, "/sign-in?error=confirmation_failed");
  }

  return buildRedirect(request, "/sign-in?error=confirmation_failed");
}
