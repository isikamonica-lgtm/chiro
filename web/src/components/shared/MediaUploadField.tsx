import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSessionUserId } from "@/features/auth/session";
import {
  uploadMedia,
  validateMediaFile,
  type MediaPurpose,
  type UploadedMedia,
} from "@/features/shopper/media";

export function MediaUploadField({
  label,
  purpose,
  value,
  onChange,
  onBusyChange,
  disabled = false,
  maximum = 1,
}: {
  label: string;
  purpose: MediaPurpose;
  value: UploadedMedia[];
  onChange: (value: UploadedMedia[]) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
  maximum?: number;
}) {
  const inputId = useId();
  const controller = useRef<AbortController | null>(null);
  const urls = useRef<string[]>([]);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<
    { url: string; video: boolean; name: string }[]
  >([]);
  useEffect(
    () => () => {
      controller.current?.abort();
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );
  return (
    <fieldset disabled={disabled || pending} className="space-y-3">
      <legend className="mb-2 font-semibold">{label}</legend>
      <label
        htmlFor={inputId}
        className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-dashed p-3 text-sm hover:bg-secondary/30"
      >
        <Upload aria-hidden="true" className="size-4" /> Choose{" "}
        {purpose === "product" ? "photos or videos" : "photo"}
      </label>
      <input
        id={inputId}
        type="file"
        aria-label={label}
        accept={
          purpose === "product"
            ? "image/jpeg,image/png,image/webp,video/mp4,video/webm"
            : "image/jpeg,image/png,image/webp"
        }
        multiple={maximum > 1}
        disabled={disabled || pending || value.length >= maximum}
        className="sr-only"
        onChange={async (event) => {
          const files = [...(event.currentTarget.files ?? [])];
          event.currentTarget.value = "";
          if (!files.length || pending) return;
          setError("");
          try {
            if (files.length + value.length > maximum)
              throw new Error(`Choose up to ${maximum} files in total.`);
            files.forEach((file) => validateMediaFile(file, purpose));
          } catch (e) {
            setError(
              e instanceof Error ? e.message : "Choose supported files.",
            );
            return;
          }
          const request = new AbortController();
          controller.current = request;
          const owner = getSessionUserId();
          const local = files.map((file) => ({
            url: URL.createObjectURL(file),
            video: file.type.startsWith("video/"),
            name: file.name,
          }));
          urls.current = local.map((item) => item.url);
          setPreviews(local);
          setPending(true);
          onBusyChange(true);
          let next = value;
          try {
            for (let index = 0; index < files.length; index++) {
              setProgress(`Uploading ${index + 1} of ${files.length}...`);
              const asset = await uploadMedia(
                files[index],
                purpose,
                request.signal,
              );
              if (request.signal.aborted || getSessionUserId() !== owner)
                return;
              next = [...next, asset];
              onChange(next);
              setPreviews((current) =>
                current.filter((item) => item.url !== local[index].url),
              );
            }
          } catch (e) {
            if (!request.signal.aborted)
              setError(
                e instanceof Error ? e.message : "Upload failed. Try again.",
              );
          } finally {
            urls.current.forEach((url) => URL.revokeObjectURL(url));
            urls.current = [];
            if (!request.signal.aborted) {
              setPreviews([]);
              setPending(false);
              setProgress("");
              onBusyChange(false);
            }
          }
        }}
      />
      <p className="text-xs text-muted-foreground">
        JPG, PNG or WebP up to 5 MB.
        {purpose === "product" &&
          " MP4 or WebM up to 20 MB and two minutes. First file must be a photo."}{" "}
        Save changes after uploading.
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {value.map((asset, index) => (
          <li key={asset.id} className="space-y-2 rounded-lg border p-2">
            {asset.resourceType === "video" ? (
              <video
                src={asset.url}
                controls
                playsInline
                preload="metadata"
                className="aspect-square w-full rounded-md bg-muted object-contain"
              />
            ) : (
              <img
                src={asset.url}
                alt={`${label} ${index + 1}`}
                className="aspect-square w-full rounded-md bg-muted object-cover"
              />
            )}
            <div className="flex flex-wrap gap-1">
              {maximum > 1 && asset.resourceType === "image" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={index === 0}
                  onClick={() =>
                    onChange([
                      asset,
                      ...value.filter((item) => item.id !== asset.id),
                    ])
                  }
                >
                  {index === 0 ? "Cover photo" : "Use as cover"}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
                onClick={() =>
                  onChange(value.filter((item) => item.id !== asset.id))
                }
              >
                Remove
              </Button>
            </div>
          </li>
        ))}
        {previews.map((item) => (
          <li key={item.url}>
            {item.video ? (
              <video
                src={item.url}
                muted
                className="aspect-square w-full rounded-md bg-muted object-contain"
              />
            ) : (
              <img
                src={item.url}
                alt={`Uploading ${item.name}`}
                className="aspect-square w-full rounded-md object-cover opacity-60"
              />
            )}
          </li>
        ))}
      </ul>
      {pending && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle
            aria-hidden="true"
            className="size-4 motion-safe:animate-spin"
          />
          {progress}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
