import { ArrowRight } from "lucide-react";
import { Link, type To } from "react-router";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { cataloguePath } from "@/features/browse/categories";
import {
  sampleProducts,
  type SampleProduct,
} from "@/features/shopper/products";
import { cn } from "@/lib/utils";

const recommendationLimit = 4;
const continueShoppingLimit = 8;

function ProductShelf({
  id,
  title,
  link,
  products,
  catalogueSearch,
  catalogueBase,
  twoRows = false,
}: {
  id: string;
  title: string;
  link: { to: To; label: string };
  products: readonly SampleProduct[];
  catalogueSearch?: string;
  catalogueBase?: string;
  twoRows?: boolean;
}) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={id} className="mt-7 sm:mt-9">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mb-4">
        <h2
          id={id}
          className="font-heading text-xl font-bold tracking-tight sm:text-2xl"
        >
          {title}
        </h2>
        <Button asChild variant="outline" size="touch">
          <Link to={link.to}>
            {link.label}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </div>
      <ul
        className={cn(
          "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4",
          (twoRows || products.length === 3) && "md:grid-cols-3",
        )}
      >
        {products.map((item, index) => (
          <li
            key={item.id}
            className={
              twoRows && index >= 6
                ? "hidden min-w-0 lg:list-item"
                : twoRows && index >= 4
                  ? "hidden min-w-0 md:list-item"
                  : "min-w-0"
            }
          >
            <ProductCard
              product={item}
              catalogueSearch={catalogueSearch}
              catalogueBase={catalogueBase}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProductRecommendations({
  product,
  catalogueSearch,
  catalogueBase,
}: {
  product: SampleProduct;
  catalogueSearch?: string;
  catalogueBase?: string;
}) {
  const available = sampleProducts.filter(
    (item) => item.id !== product.id && item.inStock,
  );
  const categoryMatches = available.filter(
    (item) => item.category === product.category,
  );
  const subcategoryMatches = product.subcategory
    ? categoryMatches.filter((item) => item.subcategory === product.subcategory)
    : [];
  const similar = subcategoryMatches.length
    ? subcategoryMatches
    : categoryMatches;
  const sameShop = (item: SampleProduct) =>
    item.vendor === product.vendor && item.locality === product.locality;
  const recommendations = [
    ...similar.filter((item) => !sameShop(item)),
    ...similar.filter(sameShop),
  ].slice(0, recommendationLimit);

  const recommendedIds = new Set(recommendations.map((item) => item.id));
  const remaining = available.filter((item) => !recommendedIds.has(item.id));
  const byCategory = new Map<string, SampleProduct>();
  for (const item of remaining) {
    if (!byCategory.has(item.category)) byCategory.set(item.category, item);
  }
  const categoryPicks = new Set(byCategory.values());
  const moreProducts = [
    ...categoryPicks,
    ...remaining.filter((item) => !categoryPicks.has(item)),
  ].slice(0, continueShoppingLimit);

  return (
    <>
      <ProductShelf
        id="product-recommendations"
        title="You may also like"
        link={{
          to: cataloguePath(
            "/products",
            product.category,
            subcategoryMatches.length ? product.subcategory : undefined,
          ),
          label: "Browse similar products",
        }}
        products={recommendations}
        catalogueSearch={catalogueSearch}
        catalogueBase={catalogueBase}
      />
      <ProductShelf
        id="continue-shopping"
        title="Continue shopping"
        link={{ to: "/products", label: "View all products" }}
        products={moreProducts}
        catalogueSearch={catalogueSearch}
        catalogueBase={catalogueBase}
        twoRows
      />
    </>
  );
}
