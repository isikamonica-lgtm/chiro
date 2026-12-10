import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ArrowLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoutePending } from "@/components/shared/AppExperience";
import { WishlistButton } from "@/components/shared/WishlistButton";
import { useBrowsingArea } from "@/features/shopper/browsing-area";
import {
  loadLiveProduct,
  type LiveProduct,
} from "@/features/shopper/live-products";
import { formatProductPrice } from "@/features/shopper/products";
import { ProductMediaGallery } from "./ProductMediaGallery";
import { LiveProductPurchaseControls } from "./LiveProductPurchaseControls";
import { recordProductView } from "@/features/shopper/recentProducts";

export default function LiveProductDetailsPage() {
  const { apiId } = useParams();
  const { state } = useLocation();
  const area = useBrowsingArea();
  const [attempt, setAttempt] = useState(0);
  const key = `${apiId}:${area?.id ?? ""}:${attempt}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    product?: LiveProduct;
    error: string;
  }>();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const id = Number(apiId);
    if (!Number.isSafeInteger(id) || id < 1) {
      queueMicrotask(() => {
        if (!controller.signal.aborted)
          setLoaded({ key, error: "", product: undefined });
      });
      return () => controller.abort();
    }
    loadLiveProduct(id, controller.signal, area?.id)
      .then((product) => {
        if (!controller.signal.aborted) setLoaded({ key, product, error: "" });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({
            key,
            error:
              error instanceof Error
                ? error.message
                : "Product could not be loaded.",
          });
      });
    return () => controller.abort();
  }, [key, apiId, area?.id]);
  const ready = loaded?.key === key;
  const viewedId = ready ? loaded.product?.id : undefined;
  useEffect(() => {
    if (viewedId) recordProductView(viewedId);
  }, [viewedId]);
  useEffect(() => {
    if (ready) heading.current?.focus({ preventScroll: true });
  }, [ready]);
  const search =
    typeof state?.catalogueSearch === "string"
      ? new URLSearchParams(state.catalogueSearch).toString()
      : "";
  const product = ready ? loaded.product : undefined;
  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="touch">
        <Link to={{ pathname: "/products", search }}>
          <ArrowLeft aria-hidden="true" />
          Back to results
        </Link>
      </Button>
      {!ready ? (
        <RoutePending />
      ) : loaded.error ? (
        <section
          role="alert"
          className="space-y-3 rounded-xl border bg-card p-5"
        >
          <h1 className="font-heading text-2xl font-bold">
            Product could not be loaded
          </h1>
          <p>{loaded.error}</p>
          <Button
            variant="outline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </Button>
        </section>
      ) : !product ? (
        <section className="space-y-3 rounded-xl border bg-card p-5">
          <h1 className="font-heading text-3xl font-bold">Product not found</h1>
          <p className="text-muted-foreground">
            This product is no longer in the public catalogue. Return to the
            results to find another listing.
          </p>
        </section>
      ) : (
        <>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <ProductMediaGallery product={product} />
            <section className="space-y-4 rounded-xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <h1
                  ref={heading}
                  tabIndex={-1}
                  className="min-w-0 flex-1 font-heading text-3xl font-bold outline-none wrap-anywhere"
                >
                  {product.name}
                </h1>
                <WishlistButton item={product} />
              </div>
              <div className="flex items-center gap-3">
                {product.storeImage && (
                  <img
                    src={product.storeImage.url}
                    alt={`${product.vendor} store`}
                    loading="lazy"
                    className="size-12 rounded-lg object-cover"
                  />
                )}
                <p className="text-sm font-semibold">{product.vendor}</p>
              </div>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin aria-hidden="true" className="size-4" />
                {product.locality}
              </p>
              <p className="font-heading text-3xl font-bold">
                {formatProductPrice(product.price)}{" "}
                <span className="text-base font-normal text-muted-foreground">
                  / {product.unit}
                </span>
              </p>
              <p className="text-sm">
                {product.inStock
                  ? `${product.availableQuantity} available`
                  : "Out of stock"}
              </p>
              {product.distanceKm !== null && (
                <p className="text-sm text-muted-foreground">
                  {product.distanceKm.toFixed(1)} km from your selected
                  neighbourhood centre.
                </p>
              )}
              <LiveProductPurchaseControls
                key={product.apiId}
                product={product}
              />
              <p className="text-sm text-muted-foreground">
                Prices are per selling unit. Different bottle sizes are separate
                products. Stock is checked when you update your cart.
              </p>
            </section>
          </div>
          <section className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="font-heading text-xl font-bold">Description</h2>
            <p className="whitespace-pre-wrap text-muted-foreground wrap-anywhere">
              {product.description ||
                "The seller has not added a description yet."}
            </p>
            <p className="text-xs text-muted-foreground">
              Public owner profiles and reviews have not been supplied for this
              listing.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
