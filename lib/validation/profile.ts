export interface CustomerProfileSettings {
  authEmail: string;
  firstName: string;
  lastName: string;
  phone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
}

export interface ProfileSettingsUpdateInput {
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_postal_code: string | null;
}

export type ProfileSettingsValidationResult =
  | { ok: true; data: ProfileSettingsUpdateInput }
  | { ok: false; message: string };

const MAX_LENGTHS = {
  firstName: 100,
  lastName: 100,
  phone: 40,
  shippingAddress: 300,
  shippingCity: 100,
  shippingState: 100,
  shippingPostalCode: 24,
} as const;

const FIELD_LABELS: Record<keyof typeof MAX_LENGTHS, string> = {
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone number",
  shippingAddress: "Street address",
  shippingCity: "City",
  shippingState: "State / Province",
  shippingPostalCode: "Postal code",
};

function readOptionalTrimmed(
  record: Record<string, unknown>,
  key: keyof typeof MAX_LENGTHS
): { ok: true; value: string | null } | { ok: false; message: string } {
  const raw = record[key];
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }

  if (typeof raw !== "string") {
    return { ok: false, message: `${FIELD_LABELS[key]} must be text.` };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (trimmed.length > MAX_LENGTHS[key]) {
    return {
      ok: false,
      message: `${FIELD_LABELS[key]} must be ${MAX_LENGTHS[key]} characters or fewer.`,
    };
  }

  return { ok: true, value: trimmed };
}

/**
 * Validates editable customer profile/shipping settings.
 * Explicitly ignores email, role, id, and country — email comes from Supabase Auth
 * and delivery country is fixed to Nigeria (NG).
 */
export function validateProfileSettingsInput(
  raw: unknown
): ProfileSettingsValidationResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, message: "Invalid settings request payload." };
  }

  const record = raw as Record<string, unknown>;

  const firstName = readOptionalTrimmed(record, "firstName");
  if (!firstName.ok) return firstName;

  const lastName = readOptionalTrimmed(record, "lastName");
  if (!lastName.ok) return lastName;

  const phone = readOptionalTrimmed(record, "phone");
  if (!phone.ok) return phone;

  const shippingAddress = readOptionalTrimmed(record, "shippingAddress");
  if (!shippingAddress.ok) return shippingAddress;

  const shippingCity = readOptionalTrimmed(record, "shippingCity");
  if (!shippingCity.ok) return shippingCity;

  const shippingState = readOptionalTrimmed(record, "shippingState");
  if (!shippingState.ok) return shippingState;

  const shippingPostalCode = readOptionalTrimmed(record, "shippingPostalCode");
  if (!shippingPostalCode.ok) return shippingPostalCode;

  return {
    ok: true,
    data: {
      first_name: firstName.value,
      last_name: lastName.value,
      phone: phone.value,
      shipping_address: shippingAddress.value,
      shipping_city: shippingCity.value,
      shipping_state: shippingState.value,
      shipping_postal_code: shippingPostalCode.value,
    },
  };
}

export function mapProfileRowToSettings(
  authEmail: string,
  row: {
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
    shipping_address?: string | null;
    shipping_city?: string | null;
    shipping_state?: string | null;
    shipping_postal_code?: string | null;
  } | null
): CustomerProfileSettings {
  return {
    authEmail,
    firstName: row?.first_name ?? "",
    lastName: row?.last_name ?? "",
    phone: row?.phone ?? "",
    shippingAddress: row?.shipping_address ?? "",
    shippingCity: row?.shipping_city ?? "",
    shippingState: row?.shipping_state ?? "",
    shippingPostalCode: row?.shipping_postal_code ?? "",
  };
}
