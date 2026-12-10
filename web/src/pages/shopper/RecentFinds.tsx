import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { getRecentProducts } from "@/features/shopper/recentProducts";
import { cn } from "@/lib/utils";

const previewLimit = 4;

export function RecentFinds({
  placement = "home",
}: {
  placement?: "home" | "cart" | "page";
}) {
  const fullPage = placement === "page";
  const inCart = placement === "cart";
  const [recentProducts] = useState(() =>
    getRecentProducts()
      .filter((product) => product.source === "live")
      .slice(0, fullPage ? undefined : previewLimit),
  );
  const products = recentProducts;
  const Heading = fullPage ? "h1" : "h2";

  if (inCart && !products.length) return null;

  return (
    <section
      aria-labelledby="recent-finds-title"
      className={
        inCart
          ? "@container border-t pt-5"
          : fullPage
            ? undefined
            : "mt-8 border-t pt-6 sm:mt-10"
      }
    >
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4">
        <Heading
          id="recent-finds-title"
          className={
            inCart
              ? "font-heading text-xl font-bold sm:text-2xl"
              : "font-heading text-2xl font-bold sm:text-3xl"
          }
        >
          {inCart ? "Recently viewed" : "Your Recent Finds"}
        </Heading>
        <Button
          asChild
          variant={inCart ? "outline" : "marketplace"}
          size="touch"
          className={inCart ? undefined : "rounded-full"}
        >
          <Link
            to={fullPage || !products.length ? "/products" : "/recent"}
            aria-label={inCart ? "See all recently viewed products" : undefined}
          >
            {fullPage ? "Browse products" : "See all"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </div>
      {products.length ? (
        <ul
          className={cn(
            "grid grid-cols-2 gap-3 sm:gap-4",
            inCart ? "@min-[44rem]:grid-cols-4" : "md:grid-cols-4 md:px-5",
          )}
        >
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} headingLevel={fullPage ? 2 : 3} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          Products you open will appear here.
        </p>
      )}
    </section>
  );
}
