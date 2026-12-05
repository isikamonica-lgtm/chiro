import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { ProductCard } from "@/components/shared/ProductCard";
import { StoreIntroduction } from "@/components/shared/StoreIntroduction";
import { Button } from "@/components/ui/button";
import {
  sampleProducts,
  type SampleProduct,
} from "@/features/shopper/products";
import { findStoreForProduct, storePath } from "@/features/shopper/stores";

export function StoreProfile({
  product,
  catalogueSearch,
  catalogueBase,
}: {
  product: SampleProduct;
  catalogueSearch?: string;
  catalogueBase?: string;
}) {
  const profile = findStoreForProduct(product);
  const relatedProducts = sampleProducts
    .filter(
      (item) =>
        item.id !== product.id &&
        item.inStock &&
        (profile
          ? item.vendorId === profile.id
          : item.vendor === product.vendor &&
            item.locality === product.locality),
    )
    .slice(0, 4);
  return (
    <div className="space-y-6 px-1 py-2 sm:px-2">
      {profile ? (
        <>
          <StoreIntroduction profile={profile} />
          <Button
            asChild
            size="touch"
            className="h-auto min-h-11 max-w-full text-left whitespace-normal"
          >
            <Link to={storePath(profile.id)}>
              Visit {profile.vendor}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </>
      ) : (
        <div>
          <h2 className="font-heading text-2xl font-bold">{product.vendor}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {product.locality} · A public store profile is not available yet.
          </p>
        </div>
      )}
      {relatedProducts.length > 0 && (
        <section className="space-y-3 border-t pt-5">
          <h3 className="font-heading text-lg font-bold">
            More from this store
          </h3>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <li key={item.id}>
                <ProductCard
                  product={item}
                  headingLevel={4}
                  catalogueSearch={catalogueSearch}
                  catalogueBase={catalogueBase}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
