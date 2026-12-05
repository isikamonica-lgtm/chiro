import { Popover } from "radix-ui";
import { useState } from "react";
import { NavLink } from "react-router";

import { AccountNavigation } from "./AccountNavigation";
import { BrowseMenuPanel, BrowseMenuTrigger } from "./BrowseMenu";
import { CartNavigationLink } from "./CartNavigationLink";
import { CategoryNavigation } from "./CategoryNavigation";
import { ChiroHomeLink } from "./ChiroHomeLink";
import { MobileShopperSearch } from "./MobileShopperSearch";
import { ShopperSearch } from "./ShopperSearch";
import { WishlistNavigationLink } from "./WishlistNavigationLink";
import { ShopperUtilityBar } from "./ShopperUtilityBar";

const mainLinks = [
  { label: "Shop products", compact: "Shop", to: "/products" },
  { label: "Find services", compact: "Services", to: "/services" },
  { label: "Hire a tasker", compact: "Errands", to: "/errands" },
  { label: "Sell on Chiro", compact: null, to: "/sell" },
];

export function ShopperNavigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-background focus:p-3 focus:text-foreground"
        href="#main-content"
      >
        Skip to content
      </a>

      <ShopperUtilityBar />

      <header className="sticky top-0 z-30 bg-card">
        <Popover.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <Popover.Anchor asChild>
            <div className="border-b bg-card">
              <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-x-2 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-8 sm:px-6">
                <div className="flex items-center gap-2">
                  <BrowseMenuTrigger className="sm:hidden" />
                  <ChiroHomeLink className="w-24 sm:w-29" />
                </div>

                <ShopperSearch
                  destination="/products"
                  className="mx-auto hidden w-full max-w-xl sm:block"
                />

                <div className="flex items-center gap-0 sm:gap-1">
                  <MobileShopperSearch />
                  <WishlistNavigationLink className="hidden sm:inline-flex" />
                  <CartNavigationLink className="sm:hover:bg-transparent sm:hover:underline" />
                  <AccountNavigation />
                </div>
              </div>
            </div>
          </Popover.Anchor>
          <BrowseMenuPanel
            current="/products"
            showSectionControls={false}
            className="border-b bg-background shadow-md sm:hidden [&>nav+nav]:py-2"
            onSelect={() => setMobileMenuOpen(false)}
          >
            <nav
              aria-label="Marketplace"
              className="pointer-events-auto mx-4 mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border"
            >
              {mainLinks.map(({ label, to }) => (
                <Popover.Close key={to} asChild>
                  <NavLink
                    to={to}
                    className="flex min-h-11 items-center bg-card px-4 py-2 text-sm font-semibold hover:bg-accent focus-visible:-outline-offset-2"
                  >
                    {label}
                  </NavLink>
                </Popover.Close>
              ))}
            </nav>
          </BrowseMenuPanel>
        </Popover.Root>

        <nav
          aria-label="Marketplace"
          className="hidden border-b bg-card sm:block"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-3 px-4 sm:px-6 md:grid-cols-4 lg:grid-cols-[15rem_repeat(4,minmax(0,1fr))]">
            <CategoryNavigation />

            {mainLinks.map(({ label, compact, to }) => (
              <NavLink
                key={to}
                to={to}
                className={`min-h-12 items-center justify-center px-1 text-center text-sm font-semibold hover:bg-accent hover:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground sm:px-3 ${compact ? "flex" : "hidden md:flex"}`}
              >
                {compact && <span className="md:hidden">{compact}</span>}
                <span className={compact ? "hidden md:inline" : undefined}>
                  {label}
                </span>
              </NavLink>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
