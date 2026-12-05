import type { ProductSummary } from "@/features/shopper/products";
import { FeaturedCarousel } from "./FeaturedCarousel";
import { ProductCard } from "./ProductCard";

export function CategoryProductCarousel({
  title,
  products,
  tone,
}: {
  title: string;
  products: readonly ProductSummary[];
  tone: "forest" | "clay" | "sage";
}) {
  return (
    <FeaturedCarousel
      title={title}
      items={products}
      tone={tone}
      itemLabel="product"
      renderItem={(product, duplicate) => (
        <ProductCard
          product={product}
          headingLevel={4}
          actionTabIndex={duplicate ? -1 : undefined}
        />
      )}
    />
  );
}
