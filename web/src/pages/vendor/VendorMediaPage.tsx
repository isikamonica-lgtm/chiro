import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MediaUploadField } from "@/components/shared/MediaUploadField";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import {
  readUploadedMedia,
  type UploadedMedia,
} from "@/features/shopper/media";
import { invalidatePublicProducts } from "@/features/shopper/public-catalogue-cache";

const card = "space-y-4 rounded-xl border bg-card p-4 sm:p-6";
const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Changes could not be saved. Try again.";
const readGallery = (value: unknown) => {
  if (!Array.isArray(value) || value.length > 6)
    throw new Error("Product media could not be read.");
  return value.map(readUploadedMedia);
};

export default function VendorMediaPage() {
  const session = useSession();
  return (
    <PortalShell
      section="Vendor"
      title="Photos & media"
      subtitle="Show shoppers your store and the products you sell."
      nav={[
        { to: "/vendor", label: "Overview", end: true },
        { to: "/vendor/products", label: "Products" },
        { to: "/vendor/media", label: "Photos & media" },
        { to: "/vendor/insights", label: "Insights" },
      ]}
    >
      <div
        key={session?.user.id}
        className="grid items-start gap-6 xl:grid-cols-2"
      >
        <StorePhotoEditor />
        <ProductMediaPicker />
      </div>
    </PortalShell>
  );
}

function StorePhotoEditor() {
  const [attempt, setAttempt] = useState(0);
  const [store, setStore] = useState<{
    imageUrl: string | null;
    businessName: string;
  }>();
  const [files, setFiles] = useState<UploadedMedia[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<{ imageUrl?: string | null; businessName: string }>(
      "vendors/me",
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted)
          setStore({ ...result, imageUrl: result.imageUrl ?? null });
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [attempt]);
  async function save(remove = false) {
    if (saving || uploading || (!remove && !files[0])) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await apiRequest<{ imageUrl: string | null }>(
        "media/store",
        { assetId: remove ? null : files[0].id },
        undefined,
        "PATCH",
      );
      setStore((current) =>
        current ? { ...current, imageUrl: result.imageUrl } : current,
      );
      setFiles([]);
      setMessage(remove ? "Store photo removed." : "Store photo saved.");
      invalidatePublicProducts();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section aria-labelledby="store-photo-title" className={card}>
      <h2 id="store-photo-title" className="font-heading text-xl font-bold">
        Store photo
      </h2>
      {!store ? (
        <>
          <p role="status">{error || "Loading your store..."}</p>
          {error && (
            <Button
              variant="outline"
              onClick={() => {
                setError("");
                setAttempt((value) => value + 1);
              }}
            >
              Try again
            </Button>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {store.businessName}: use a clear photo of your shopfront or store
            identity.
          </p>
          {store.imageUrl && (
            <img
              src={store.imageUrl}
              alt={`${store.businessName} store`}
              className="aspect-video w-full rounded-lg object-cover"
            />
          )}
          <MediaUploadField
            label="New store photo"
            purpose="store"
            value={files}
            onChange={setFiles}
            onBusyChange={setUploading}
            disabled={saving}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="marketplace"
              size="touch"
              disabled={!files.length || saving || uploading}
              onClick={() => void save()}
            >
              {saving ? "Saving..." : "Save store photo"}
            </Button>
            {store.imageUrl && (
              <Button
                variant="outline"
                size="touch"
                disabled={saving || uploading}
                onClick={() => void save(true)}
              >
                Remove saved photo
              </Button>
            )}
          </div>
        </>
      )}
      {store && error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
    </section>
  );
}

function ProductMediaPicker() {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const key = `${page}:${attempt}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    items: { id: number; name: string; imageUrl: string | null }[];
    total: number;
    error?: string;
  }>();
  const [selected, setSelected] = useState(0);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<{
      items: { id: number; name: string; imageUrl: string | null }[];
      total: number;
    }>(`vendor/products?page=${page}&limit=20`, undefined, controller.signal)
      .then((result) => {
        if (!Array.isArray(result.items) || !Number.isSafeInteger(result.total))
          throw new Error("Your products could not be read.");
        if (!controller.signal.aborted) setLoaded({ ...result, key });
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({ key, items: [], total: 0, error: errorMessage(e) });
      });
    return () => controller.abort();
  }, [page, key]);
  const ready = loaded?.key === key;
  const product = ready
    ? (loaded.items.find((item) => item.id === selected) ?? loaded.items[0])
    : undefined;
  return (
    <section aria-labelledby="product-media-title" className={card}>
      <h2 id="product-media-title" className="font-heading text-xl font-bold">
        Product photos & videos
      </h2>
      {!ready ? (
        <p role="status">Loading your products...</p>
      ) : loaded.error ? (
        <>
          <p role="alert" className="text-sm text-destructive">
            {loaded.error}
          </p>
          <Button
            variant="outline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </Button>
        </>
      ) : (
        <>
          {!loaded.items.length ? (
            <p className="text-sm text-muted-foreground">
              Add a product to your approved store catalogue before uploading
              its gallery.
            </p>
          ) : (
            <>
              <label
                htmlFor="media-product"
                className="block text-sm font-semibold"
              >
                Choose product
              </label>
              <select
                id="media-product"
                className="min-h-11 w-full rounded-lg border bg-background px-3 text-base"
                value={product?.id ?? ""}
                disabled={uploading}
                onChange={(event) => setSelected(Number(event.target.value))}
              >
                {loaded.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {product && (
                <ProductGalleryEditor
                  key={product.id}
                  product={product}
                  onUploading={setUploading}
                />
              )}
            </>
          )}
          {loaded.total > 20 && (
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                disabled={page === 1 || uploading}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span className="text-sm">
                Page {page} of {Math.ceil(loaded.total / 20)}
              </span>
              <Button
                variant="outline"
                disabled={page * 20 >= loaded.total || uploading}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ProductGalleryEditor({
  product,
  onUploading,
}: {
  product: { id: number; name: string; imageUrl: string | null };
  onUploading: (busy: boolean) => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [files, setFiles] = useState<UploadedMedia[]>([]);
  const [legacyCover, setLegacyCover] = useState(product.imageUrl);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>(
      `media/products/${product.id}`,
      undefined,
      controller.signal,
    )
      .then(readGallery)
      .then((assets) => {
        if (!controller.signal.aborted) {
          setFiles(assets);
          setLoaded(true);
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [product.id, attempt]);
  async function save() {
    if (saving || uploading || !loaded) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const assets = readGallery(
        await apiRequest<unknown>(
          `media/products/${product.id}`,
          { assetIds: files.map((file) => file.id) },
          undefined,
          "PATCH",
        ),
      );
      setFiles(assets);
      setLegacyCover(assets[0]?.url ?? null);
      setDirty(false);
      setMessage("Product gallery saved.");
      invalidatePublicProducts();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }
  if (!loaded)
    return (
      <div className="space-y-2">
        <p role="status">{error || "Loading product media..."}</p>
        {error && (
          <Button
            variant="outline"
            onClick={() => {
              setError("");
              setAttempt((value) => value + 1);
            }}
          >
            Retry media
          </Button>
        )}
      </div>
    );
  return (
    <div className="space-y-4">
      {!files.length && legacyCover && (
        <div className="space-y-2">
          <p className="text-sm">Current cover photo</p>
          <img
            src={legacyCover}
            alt={product.name}
            className="size-28 rounded-lg object-cover"
          />
          <Button
            variant="outline"
            size="sm"
            disabled={saving || uploading}
            onClick={() => {
              setLegacyCover(null);
              setDirty(true);
            }}
          >
            Remove current cover
          </Button>
        </div>
      )}
      <MediaUploadField
        label="Product gallery"
        purpose="product"
        value={files}
        maximum={6}
        disabled={saving}
        onChange={(assets) => {
          setFiles(assets);
          setDirty(true);
          setMessage("");
        }}
        onBusyChange={(busy) => {
          setUploading(busy);
          onUploading(busy);
        }}
      />
      {files[0]?.resourceType === "video" && (
        <p className="text-sm text-destructive">
          Choose a photo as the cover before saving.
        </p>
      )}
      <Button
        variant="marketplace"
        size="touch"
        disabled={
          !dirty || uploading || saving || files[0]?.resourceType === "video"
        }
        onClick={() => void save()}
      >
        {saving ? "Saving..." : "Save product gallery"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
    </div>
  );
}
