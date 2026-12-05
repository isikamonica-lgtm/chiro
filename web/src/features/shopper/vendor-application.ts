import type { AuthUser } from "@/features/auth/session";

export type SellerLocation = { id: number; name: string; path: string[] };
export type SellerProfile = AuthUser & {
  phone?: string | null;
  location?: { id: number } | null;
  vendor?: { id: number; status: string } | null;
};
export type VendorApplication = {
  id: number;
  businessName: string;
  description?: string | null;
  phone: string;
  locationId: number;
  latitude: number;
  longitude: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote?: string | null;
};
export type VendorApplicationDraft = {
  businessName: string;
  description: string;
  phone: string;
  locationId: string;
  latitude: string;
  longitude: string;
};

export function applicationPayload(
  draft: VendorApplicationDraft,
  locations: readonly SellerLocation[],
) {
  const phone = draft.phone.trim().replace(/[\s()-]/g, "");
  if (!draft.businessName.trim() || draft.businessName.trim().length > 100)
    throw new Error("Enter a business name of up to 100 characters.");
  if (draft.description.trim().length > 500)
    throw new Error("Keep the business description within 500 characters.");
  if (!/^\+?\d{9,15}$/.test(phone))
    throw new Error(
      "Enter a phone number with 9–15 digits, optionally starting with +.",
    );
  const locationId = Number(draft.locationId);
  if (
    !Number.isSafeInteger(locationId) ||
    !locations.some((location) => location.id === locationId)
  )
    throw new Error("Choose a neighbourhood from the available locations.");
  const latitude = Number(draft.latitude);
  const longitude = Number(draft.longitude);
  if (
    !draft.latitude.trim() ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  )
    throw new Error("Enter a latitude between -90 and 90.");
  if (
    !draft.longitude.trim() ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  )
    throw new Error("Enter a longitude between -180 and 180.");
  return {
    businessName: draft.businessName.trim(),
    description: draft.description.trim(),
    phone,
    locationId,
    latitude,
    longitude,
  };
}

export function readVendorApplication(value: unknown): VendorApplication {
  if (!value || typeof value !== "object")
    throw new Error(
      "The application response could not be read. Check your application status before submitting again.",
    );
  const record = value as Partial<VendorApplication>;
  if (
    !Number.isSafeInteger(record.id) ||
    !record.id ||
    record.id < 1 ||
    typeof record.businessName !== "string" ||
    typeof record.phone !== "string" ||
    !["PENDING", "APPROVED", "REJECTED"].includes(record.status ?? "") ||
    typeof record.latitude !== "number" ||
    !Number.isFinite(record.latitude) ||
    typeof record.longitude !== "number" ||
    !Number.isFinite(record.longitude) ||
    !Number.isSafeInteger(record.locationId) ||
    !record.locationId ||
    record.locationId < 1 ||
    (record.reviewNote != null && typeof record.reviewNote !== "string")
  )
    throw new Error(
      "The application response could not be read. Check your application status before submitting again.",
    );
  return record as VendorApplication;
}
