import { ArrowRight, Handbag, Package, Wrench } from "lucide-react";
import { Link } from "react-router";
import { CategoryBanner } from "@/components/shared/CategoryBanner";
import { MarketplaceCallout } from "@/components/shared/MarketplaceCallout";
import { ShopperNavigation } from "@/components/shared/ShopperNavigation";
import { Button } from "@/components/ui/button";
import { FeaturedProducts } from "./FeaturedProducts";
import { HomeServiceSections } from "./HomeServiceSections";
import { MarketplaceFooter } from "./MarketplaceFooter";
import { MarketplaceGuide } from "./MarketplaceGuide";
import { RecentFinds } from "./RecentFinds";

const marketplaceActions = [
  {
    to: "/products",
    title: "Shop products",
    description: "From fresh produce to electronics.",
    icon: Handbag,
  },
  {
    to: "/services",
    title: "Find services",
    description: "Laundry, repairs and more.",
    icon: Wrench,
  },
  {
    to: "/errands",
    title: "Hire a tasker",
    description: "Get help with pickups and everyday errands.",
    icon: Package,
  },
];

export function HomePage() {
  return (
    <>
      <ShopperNavigation />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl scroll-mt-56 overflow-x-clip px-4 pb-10 pt-3 sm:scroll-mt-44 sm:px-6 sm:pt-4 lg:scroll-mt-32"
      >
        <section
          aria-labelledby="home-hero-title"
          className="relative isolate flex min-h-104 items-end text-market-paper sm:min-h-112 sm:items-center lg:min-h-132"
        >
          <svg aria-hidden="true" focusable="false" className="absolute size-0">
            <defs>
              <clipPath id="home-hero-frame" clipPathUnits="objectBoundingBox">
                <path
                  d="M .022 0 H .978
                         C .991 0 1 .021 1 .05
                         V .744 C 1 .772 .991 .79 .978 .79
                         H .386 C .359 .79 .359 .8425 .359 .895
                         C .359 .9475 .359 1 .327 1
                         H .023 C .01 1 0 .979 0 .95
                         V .05 C 0 .021 .009 0 .022 0 Z"
                />
              </clipPath>
            </defs>
          </svg>
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 overflow-hidden rounded-2xl bg-ink bg-[url(/home-vendor.webp)] bg-cover bg-position:[65%_center] sm:bg-position:[center_44%] lg:rounded-none lg:[clip-path:url(#home-hero-frame)]"
          >
            <div className="absolute inset-0 bg-linear-to-r from-ink/95 via-ink/75 to-ink/10 sm:from-ink/95 sm:from-5% sm:via-ink/75 sm:via-37% sm:to-ink/0 sm:to-76%" />
          </div>
          <div className="w-full px-5 py-8 sm:max-w-[56%] sm:px-8 lg:max-w-[46%] lg:px-11 lg:py-14">
            <p className="text-sm font-semibold text-market-paper/95">
              Your neighbourhood market
            </p>
            <h1
              id="home-hero-title"
              className="mt-2 max-w-[13ch] font-heading text-[clamp(2.3rem,5vw,4rem)] leading-[1.02] font-bold tracking-tight"
            >
              Find what you need nearby.
            </h1>
            <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-market-paper/95 sm:text-base">
              Shop from local stores, discover services, and get a hand with
              everyday errands.
            </p>
            <Button
              asChild
              variant="marketplace-inverse"
              size="touch"
              className="mt-5"
            >
              <Link to="/products">
                Explore your market
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </section>

        <nav
          aria-label="Explore the marketplace"
          className="relative z-10 mt-3 grid gap-2 sm:grid-cols-3 sm:gap-3 lg:-mt-25 lg:ml-[37%] lg:mr-3"
        >
          {marketplaceActions.map(({ to, title, description, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="lift-on-hover group relative flex min-h-22 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-market-paper shadow-sm hover:bg-forest focus-visible:outline-forest sm:min-h-36 sm:flex-col sm:items-start sm:gap-4 sm:py-4"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-market-paper text-forest">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold group-hover:underline">
                  {title}
                </span>
                <span className="mt-1 block text-sm leading-snug text-market-paper/85">
                  {description}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="ml-auto size-4 shrink-0 text-market-paper/85 sm:absolute sm:top-6 sm:right-4"
              />
            </Link>
          ))}
        </nav>

        <RecentFinds />

        <section
          aria-label="Shop by category"
          className="mt-12 grid gap-x-4 gap-y-12 sm:mt-10 md:grid-cols-2 md:mt-20 xl:flex xl:justify-around "
        >
          <CategoryBanner
            category="groceries-produce"
            title="Groceries & Produce"
            description="Shop fresh fruit, vegetables, and pantry staples from nearby stores."
            action="Shop groceries"
            tone="clay"
            image={{ src: "/category-banana-plant.webp", size: 518 }}
          />
          <CategoryBanner
            category="electronics-appliances"
            title="Electronics & Appliances"
            description="Browse electronics and home appliances from nearby shops."
            action="Shop electronics"
            tone="forest"
            image={{ src: "/category-blender.webp", size: 311 }}
          />
        </section>

        <FeaturedProducts />
        <HomeServiceSections />

        <section
          aria-label="Errands and selling on Chiro"
          className="mt-10 flex flex-col items-center gap-12 sm:mt-14 lg:grid lg:place-items-center lg:mt-20 lg:grid-cols-2 lg:gap-5"
        >
          <MarketplaceCallout
            title="Need a hand with an errand?"
            description="Ask a local tasker to collect a parcel, shop from a list, or drop something off."
            action="Explore errands"
            to="/errands"
            image="/cta-tasker.webp"
            imageSide="left"
          />
          <MarketplaceCallout
            title="Run a local business?"
            description="Apply to list your products or services and reach shoppers in your area."
            action="How to sell on Chiro"
            to="/sell"
            image="/cta-vendor.webp"
            imageSide="right"
          />
        </section>

        <MarketplaceGuide />
      </main>
      <MarketplaceFooter />
    </>
  );
}
