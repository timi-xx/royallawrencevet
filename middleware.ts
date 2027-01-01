import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: [
    /*
     * Refresh Supabase Auth cookies on app requests while excluding:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico and common static image assets
     * - api/payments/paystack/* (raw-body HMAC webhook and payment callback)
     * - api/checkout/start (must inspect raw auth cookies itself so expired or
     *   invalid cookies return 401 INVALID_AUTH_SESSION instead of being cleared
     *   silently into a guest checkout)
     * - api/account/profile (returns explicit 401 on expired/invalid cookies)
     * - api/admin/* (returns explicit 401/403 on expired/invalid/unauthorized cookies)
     * - api/auth/sign-out (explicitly clears auth cookies itself)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/payments/paystack/|api/checkout/start(?:/|$)|api/account/profile(?:/|$)|api/admin(?:/|$)|api/auth/sign-out(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
