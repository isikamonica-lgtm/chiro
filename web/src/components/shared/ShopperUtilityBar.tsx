import { Handbag, Phone } from "lucide-react";
import { Link } from "react-router";
import { BrowsingAreaBar } from "./BrowsingAreaBar";

export function ShopperUtilityBar() {
  return (
    <div data-shopper-utility className="bg-forest text-market-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:px-6 lg:grid-cols-[1fr_minmax(0,1.5fr)_1fr]">
        <span className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold sm:text-sm">
          <Phone aria-hidden="true" className="size-4 shrink-0" />
          Shopping helpline
        </span>
        <div className="col-span-2 row-start-2 min-w-0 border-t border-white/15 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:border-0">
          <BrowsingAreaBar />
        </div>
        <nav
          aria-label="Account and support"
          className="col-start-2 row-start-1 flex items-center justify-end gap-3 sm:gap-6 lg:col-start-3"
        >
          <Link
            className="hidden min-h-11 items-center whitespace-nowrap text-sm hover:underline focus-visible:outline-market-paper md:inline-flex"
            to="/help"
          >
            Help &amp; support
          </Link>
          <Link
            className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap text-xs hover:underline focus-visible:outline-market-paper sm:gap-2 sm:text-sm"
            to="/account/orders"
          >
            My orders
            <Handbag aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        </nav>
      </div>
    </div>
  );
}
