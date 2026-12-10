import { useEffect, useState } from "react";
import { ProductPhoto } from "./ProductPhoto";
import type { ProductSummary } from "@/features/shopper/products";
import {
  cachedLiveProduct,
  liveProductImage,
  loadLiveProduct,
} from "@/features/shopper/live-products";

type Image = ProductSummary["image"];
type Item = {
  productId?: number;
  productName: string;
  image?: Image;
  imageUrl?: string | null;
};
const pending = new Map<number, Promise<Image>>();
function loadImage(productId: number): Promise<Image> {
  const cached = cachedLiveProduct(`live-${productId}`);
  if (cached) return Promise.resolve(cached.image);
  const running = pending.get(productId);
  if (running) return running;
  const request = loadLiveProduct(productId, AbortSignal.timeout(15000))
    .then((product) => product?.image)
    .catch(() => undefined)
    .finally(() => pending.delete(productId));
  pending.set(productId, request);
  return request;
}

export function OrderProductImages({ items }: { items: readonly Item[] }) {
  const shown = items.slice(0, 2);
  const [images, setImages] = useState<Record<number, Image>>({});
  const missing = shown.filter(
    (item) =>
      item.productId &&
      !item.image &&
      !liveProductImage(item.imageUrl) &&
      !cachedLiveProduct(`live-${item.productId}`),
  );
  const key = missing.map((item) => item.productId).join(",");
  useEffect(() => {
    if (!key) return;
    let active = true;
    const ids = key.split(",").map(Number);
    Promise.all(ids.map(async (id) => [id, await loadImage(id)] as const)).then(
      (entries) => {
        if (active) setImages(Object.fromEntries(entries));
      },
    );
    return () => {
      active = false;
    };
  }, [key]);
  return (
    <div
      role="img"
      aria-label={`Ordered products: ${shown.map((item) => item.productName).join(" and ")}`}
      className="flex size-16 shrink-0 gap-0.5 overflow-hidden rounded-md bg-muted sm:size-20"
    >
      {shown.map((item, index) => (
        <ProductPhoto
          key={`${item.productId ?? "sample"}:${index}`}
          image={
            item.image ??
            liveProductImage(item.imageUrl) ??
            (item.productId
              ? (cachedLiveProduct(`live-${item.productId}`)?.image ??
                images[item.productId])
              : undefined)
          }
          className="h-full min-w-0 flex-1"
        />
      ))}
    </div>
  );
}
