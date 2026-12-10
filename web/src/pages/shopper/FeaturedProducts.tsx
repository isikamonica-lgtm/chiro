import { CategoryProductCarousel } from "@/components/shared/CategoryProductCarousel";
import { Button } from "@/components/ui/button";
import { useBrowsingArea } from "@/features/shopper/browsing-area";
import type { LiveProduct } from "@/features/shopper/live-products";
import { useCatalogueProducts } from "@/features/shopper/catalogue-queries";

const preferred = ["groceries-produce", "household-essentials", "water-drinks"];
const tones = ["forest", "clay", "sage"] as const;

export function FeaturedProducts() {
  const area = useBrowsingArea();
  const locationId = area?.id;
  const scope =
    area && area.latitude !== null && area.longitude !== null
      ? "nearby"
      : "all";
  const catalogue = useCatalogueProducts(locationId, scope);
  const ready = catalogue.data !== undefined;
  const loaded = { products: catalogue.data ?? [], error: catalogue.error };
  const groups = new Map<string, { title: string; products: LiveProduct[] }>();
  if (ready)
    for (const product of loaded.products) {
      if (!product.inStock) continue;
      const group = groups.get(product.category) ?? {
        title: product.categoryName,
        products: [],
      };
      if (group.products.length < 10) group.products.push(product);
      groups.set(product.category, group);
    }
  const rank = (slug: string) =>
    preferred.includes(slug) ? preferred.indexOf(slug) : preferred.length;
  const featured = [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .slice(0, 3);
  return (
    <section
      aria-labelledby="featured-products-title"
      className="mt-10 sm:mt-14"
    >
      <h2
        id="featured-products-title"
        className="font-heading text-2xl font-bold sm:text-3xl"
      >
        Featured Products
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        {scope === "nearby"
          ? "Available from shops near your selected area."
          : "Available products. Choose an area to discover shops nearby."}
      </p>
      {ready && (catalogue.fetching || loaded.error) && (
        <p role="status" className="mb-3 text-xs text-muted-foreground">
          {loaded.error
            ? "Showing saved products. Updates could not load."
            : "Updating products..."}
          {loaded.error && (
            <Button
              variant="link"
              size="sm"
              onClick={() => void catalogue.refresh()}
            >
              Try again
            </Button>
          )}
        </p>
      )}
      {!ready && !loaded.error ? (
        <p role="status">Loading products…</p>
      ) : loaded.error && !loaded.products.length ? (
        <div role="alert" className="space-y-3 rounded-xl border bg-card p-4">
          <p>{loaded.error}</p>
          <Button
            variant="outline"
            size="touch"
            onClick={() => void catalogue.refresh()}
          >
            Try again
          </Button>
        </div>
      ) : featured.length ? (
        <div className="space-y-4 sm:space-y-6">
          {featured.map(([category, group], index) => (
            <CategoryProductCarousel
              key={category}
              title={group.title}
              products={group.products}
              tone={
                tones[preferred.includes(category) ? rank(category) : index]
              }
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          No products are available here yet. Try another area or expand your
          search in Shop.
        </p>
      )}
    </section>
  );
}
