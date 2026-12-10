import { apiRequest } from "@/features/auth/session";

export type MediaPurpose = "profile" | "product" | "store";
export type UploadedMedia = {
  id: string;
  publicId: string;
  url: string;
  resourceType: "image" | "video";
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  duration: number | null;
};

export function validateMediaFile(file: Blob, purpose: MediaPurpose) {
  const video = ["video/mp4", "video/webm"].includes(file.type);
  const image = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  if (!image && !(video && purpose === "product"))
    throw new Error(
      purpose === "product"
        ? "Choose JPG, PNG, WebP, MP4 or WebM."
        : "Choose a JPG, PNG or WebP image.",
    );
  if (!file.size) throw new Error("This file is empty. Choose another file.");
  if (file.size > (video ? 20 : 5) * 1024 * 1024)
    throw new Error(
      video
        ? "Videos must be 20 MB or smaller."
        : "Images must be 5 MB or smaller.",
    );
}

export function readUploadedMedia(value: unknown): UploadedMedia {
  const row = value as UploadedMedia;
  if (
    !row ||
    typeof row.id !== "string" ||
    !row.id ||
    typeof row.publicId !== "string" ||
    typeof row.url !== "string" ||
    !row.url.startsWith("https://") ||
    !["image", "video"].includes(row.resourceType) ||
    !Number.isFinite(row.bytes) ||
    row.bytes <= 0
  )
    throw new Error("The uploaded file could not be confirmed. Try again.");
  return row;
}

/** Upload through Chiro; Cloudinary credentials never enter the frontend. */
export async function uploadMedia(
  file: Blob,
  purpose: MediaPurpose,
  signal?: AbortSignal,
) {
  validateMediaFile(file, purpose);
  const data = new FormData();
  data.append("purpose", purpose);
  data.append("file", file, file instanceof File ? file.name : "profile.jpg");
  return readUploadedMedia(
    await apiRequest<unknown>("media/upload", data, signal),
  );
}
