import { useState } from "react";
import { Popover } from "radix-ui";
import { Outlet, useMatch } from "react-router";
import {
  BrowseMenuPanel,
  BrowseMenuTrigger,
} from "@/components/shared/BrowseMenu";
import { AccountNavigation } from "@/components/shared/AccountNavigation";
import { CartNavigationLink } from "@/components/shared/CartNavigationLink";
import { ChiroHomeLink } from "@/components/shared/ChiroHomeLink";
import { MobileShopperSearch } from "@/components/shared/MobileShopperSearch";
import { ShopperSearch } from "@/components/shared/ShopperSearch";
import { MarketplaceFooter } from "@/pages/shopper/MarketplaceFooter";
import { WishlistNavigationLink } from "@/components/shared/WishlistNavigationLink";
import { ShopperUtilityBar } from "@/components/shared/ShopperUtilityBar";

export function BrowseLayout() {
  const isShop = useMatch("/products") !== null;
  const isServices = useMatch("/services") !== null;
  const isErrands = useMatch("/errands") !== null;
  const isSell = useMatch("/sell") !== null;
  const storeMatch = useMatch("/vendors/:vendorId");
  const isServiceDetail = useMatch("/services/:serviceId") !== null;
  const isBooking = useMatch("/services/:serviceId/book") !== null;
  const isServiceRequests = useMatch("/service-requests") !== null;
  const liveProductMatch = useMatch("/products/live/:apiId");
  const isProductDetail =
    useMatch("/products/:productId") !== null || liveProductMatch !== null;
  const destination =
    useMatch("/services/*") || isServiceRequests ? "/services" : "/products";
  const isErrandSearch = useMatch("/errands") !== null;
  const searchDestination = storeMatch
    ? (`/vendors/${encodeURIComponent(storeMatch.params.vendorId ?? "")}` as const)
    : isErrandSearch
      ? "/errands"
      : destination;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <ShopperUtilityBar />
      <Popover.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Popover.Anchor asChild>
          <header className="sticky top-0 z-30 border-b bg-card">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-background focus:p-3"
            >
              Skip to content
            </a>
            <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-x-2 px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-5 sm:px-6">
              <div className="flex items-center gap-2 sm:gap-3">
                <BrowseMenuTrigger />
                <ChiroHomeLink className="w-24 sm:w-29" />
              </div>
              <ShopperSearch
                destination={searchDestination}
                className="hidden w-full max-w-lg justify-self-center sm:block"
              />
              <div className="flex items-center gap-0 sm:gap-1">
                <MobileShopperSearch destination={searchDestination} />
                <WishlistNavigationLink className="hidden sm:inline-flex" />
                <CartNavigationLink className="text-sm" />
                <AccountNavigation />
              </div>
            </div>
          </header>
        </Popover.Anchor>
        <BrowseMenuPanel
          current={destination}
          className="pointer-events-auto border-b bg-card shadow-md"
          onSelect={() => setMenuOpen(false)}
        />
      </Popover.Root>
      <main
        id="main-content"
        tabIndex={-1}
        className={
          isShop || isServices || isErrands || isSell || storeMatch
            ? undefined
            : "mx-auto max-w-7xl px-4 py-10 sm:px-6"
        }
      >
        <Outlet />
      </main>
      {(isShop ||
        isServices ||
        isErrands ||
        isSell ||
        storeMatch ||
        isServiceDetail ||
        isBooking ||
        isServiceRequests ||
        isProductDetail) && <MarketplaceFooter />}
    </>
  );
}
