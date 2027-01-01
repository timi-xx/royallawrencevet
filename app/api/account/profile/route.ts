import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  mapProfileRowToSettings,
  validateProfileSettingsInput,
} from "@/lib/validation/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROFILE_SELECT_COLUMNS =
  "first_name, last_name, phone, shipping_address, shipping_city, shipping_state, shipping_postal_code";

async function getAuthenticatedUserClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: "Customer accounts are not configured in this environment.",
          code: "AUTH_UNAVAILABLE",
        },
        { status: 503 }
      ),
    };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous === true) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: "Your session has expired or is invalid. Please sign in again.",
          code: "INVALID_AUTH_SESSION",
        },
        { status: 401 }
      ),
    };
  }

  return { ok: true as const, supabase, user: data.user };
}

export async function GET(): Promise<NextResponse> {
  const auth = await getAuthenticatedUserClient();
  if (!auth.ok) {
    return auth.response;
  }

  const { data: row, error } = await auth.supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      {
        error: "Unable to load your saved details right now.",
        code: "PROFILE_LOAD_FAILED",
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    mapProfileRowToSettings(auth.user.email ?? "", row),
    { status: 200 }
  );
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const auth = await getAuthenticatedUserClient();
  if (!auth.ok) {
    return auth.response;
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const validation = validateProfileSettingsInput(payload);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.message, code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  // Uses the customer's own session cookies so Supabase RLS enforces id = auth.uid().
  // Never writes email or role from this endpoint.
  const { data: updated, error } = await auth.supabase
    .from("profiles")
    .update(validation.data)
    .eq("id", auth.user.id)
    .select(PROFILE_SELECT_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: "Unable to save your settings right now.",
        code: "PROFILE_SAVE_FAILED",
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    mapProfileRowToSettings(auth.user.email ?? "", updated),
    { status: 200 }
  );
}
