import { Outlet, useMatch } from "react-router";
import { AccountNavigation } from "@/components/shared/AccountNavigation";
import { CartNavigationLink } from "@/components/shared/CartNavigationLink";
import { ChiroHomeLink } from "@/components/shared/ChiroHomeLink";
import { MarketplaceFooter } from "@/pages/shopper/MarketplaceFooter";
import { WishlistNavigationLink } from "@/components/shared/WishlistNavigationLink";

type ShopperFlowLayoutProps = {
  section?: "Sell on Chiro";
};

export function ShopperFlowLayout({ section }: ShopperFlowLayoutProps) {
  const isCart = useMatch("/cart") !== null;
  const isCheckout = useMatch("/checkout/*") !== null;
  const isAccount = useMatch("/account/*") !== null;
  const isWishlist = useMatch("/wishlist") !== null;

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-card text-card-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-background focus:p-3 focus:text-foreground"
        >
          Skip to content
        </a>
        <div
          className={
            "mx-auto flex min-h-16 flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6 " +
            (isAccount || section ? "max-w-7xl" : "max-w-5xl")
          }
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-3">
            <ChiroHomeLink />
            {section && (
              <span className="hidden border-l pl-3 font-heading text-sm font-semibold sm:inline">
                {section}
              </span>
            )}
          </div>
          {(isCart || isCheckout || isAccount || isWishlist) && (
            <nav
              aria-label={
                isCheckout
                  ? "Checkout navigation"
                  : isAccount
                    ? "Account navigation"
                    : isWishlist
                      ? "Shopping navigation"
                      : "Cart navigation"
              }
              className="flex items-center gap-1 sm:gap-3"
            >
              {/* <Link
                to={isCheckout ? "/cart" : "/products"}
                className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold hover:bg-accent"
              >
                {isCheckout ? "Edit cart" : "Shop products"}
              </Link> */}
              <WishlistNavigationLink />
              <CartNavigationLink className="text-sm" />
              <AccountNavigation />
            </nav>
          )}
          {section && (
            <nav
              aria-label={`${section} navigation`}
              className="flex items-center gap-3 text-sm font-semibold sm:gap-5"
            >
              <AccountNavigation />
            </nav>
          )}
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className={
          section
            ? undefined
            : "mx-auto px-4 py-6 sm:px-6 sm:py-10 " +
              (isAccount ? "max-w-7xl" : "max-w-5xl")
        }
      >
        <Outlet />
      </main>
      {(section || isCart || isCheckout || isAccount || isWishlist) && (
        <MarketplaceFooter />
      )}
    </>
  );
}
