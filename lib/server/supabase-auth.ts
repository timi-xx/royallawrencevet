import {
  CheckoutError,
  type SupabaseServerConfig,
} from "@/lib/server/checkout-config";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export type BearerTokenParseResult =
  | { present: false }
  | { present: true; valid: false }
  | { present: true; valid: true; token: string };

export interface VerifiedSupabaseAuthResult {
  userId: string | null;
}

export type ResolveCookieCustomerId = () => Promise<string | null>;

interface RawAuthUserResponse {
  id?: unknown;
  is_anonymous?: unknown;
}

export function extractBearerToken(
  authorizationHeader: string | null
): BearerTokenParseResult {
  if (authorizationHeader === null) {
    return { present: false };
  }

  const trimmed = authorizationHeader.trim();
  if (!trimmed) {
    return { present: false };
  }

  const match = BEARER_PATTERN.exec(trimmed);
  if (!match || !match[1]) {
    return { present: true, valid: false };
  }

  return { present: true, valid: true, token: match[1] };
}

/**
 * Verifies an explicit Supabase Auth access token directly against Supabase Auth
 * (`/auth/v1/user`) — no custom JWT parsing or local cookie decoding.
 * Returns `{ userId: null }` for anonymous Supabase Auth users so they stay
 * on the guest-checkout path.
 */
export async function verifySupabaseAccessToken(
  config: SupabaseServerConfig,
  accessToken: string
): Promise<VerifiedSupabaseAuthResult> {
  let response: Response;
  try {
    response = await fetch(`${config.url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: config.secretKey,
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });
  } catch (error) {
    throw new CheckoutError(
      502,
      "AUTH_VERIFICATION_FAILED",
      "Unable to verify your session right now.",
      error
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new CheckoutError(
      401,
      "INVALID_AUTH_SESSION",
      "Your session is invalid or expired. Please sign in again."
    );
  }

  if (!response.ok) {
    throw new CheckoutError(
      502,
      "AUTH_VERIFICATION_FAILED",
      "Unable to verify your session right now."
    );
  }

  let body: RawAuthUserResponse;
  try {
    body = (await response.json()) as RawAuthUserResponse;
  } catch (error) {
    throw new CheckoutError(
      502,
      "AUTH_VERIFICATION_FAILED",
      "Unable to verify your session right now.",
      error
    );
  }

  if (body.is_anonymous === true) {
    return { userId: null };
  }

  if (typeof body.id !== "string" || !UUID_PATTERN.test(body.id.trim())) {
    throw new CheckoutError(
      502,
      "AUTH_VERIFICATION_FAILED",
      "Unable to verify your session right now."
    );
  }

  return { userId: body.id.trim().toLowerCase() };
}

/**
 * Normalizes a verified Supabase Auth user object returned by `auth.getUser()`
 * so anonymous users and malformed IDs never attach to orders.
 */
export function extractVerifiedUserId(
  user: { id?: unknown; is_anonymous?: unknown } | null | undefined
): string | null {
  if (!user || user.is_anonymous === true) {
    return null;
  }

  if (typeof user.id !== "string" || !UUID_PATTERN.test(user.id.trim())) {
    return null;
  }

  return user.id.trim().toLowerCase();
}

/**
 * Resolves the verified Supabase Auth user ID for checkout order association:
 * - Explicit Authorization header present:
 *   - Malformed or rejected Bearer token -> throws 401 `INVALID_AUTH_SESSION`.
 *   - Valid Bearer token -> verified Supabase Auth user ID (or `null` if anonymous).
 * - No Authorization header:
 *   - If `resolveCookieUserId` is supplied (via `@supabase/ssr` `auth.getUser()`),
 *     returns its verified non-anonymous user ID, or `null` for guest checkout.
 *   - Otherwise returns `null` (guest checkout).
 */
export async function resolveVerifiedCustomerId(
  config: SupabaseServerConfig,
  authorizationHeader: string | null,
  verifyToken: (
    cfg: SupabaseServerConfig,
    token: string
  ) => Promise<VerifiedSupabaseAuthResult> = verifySupabaseAccessToken,
  resolveCookieUserId?: ResolveCookieCustomerId
): Promise<string | null> {
  const parsed = extractBearerToken(authorizationHeader);
  if (parsed.present) {
    if (!parsed.valid) {
      throw new CheckoutError(
        401,
        "INVALID_AUTH_SESSION",
        "Your session is invalid or expired. Please sign in again."
      );
    }

    const verified = await verifyToken(config, parsed.token);
    return verified.userId;
  }

  if (!resolveCookieUserId) {
    return null;
  }

  const cookieUserId = await resolveCookieUserId();
  if (typeof cookieUserId !== "string" || !UUID_PATTERN.test(cookieUserId.trim())) {
    return null;
  }

  return cookieUserId.trim().toLowerCase();
}
