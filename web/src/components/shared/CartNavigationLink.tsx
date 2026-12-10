import { ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { useCart } from "@/features/shopper/cart";
import { useLiveCart } from "@/features/shopper/live-cart";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/utils";

export function CartNavigationLink({ className }: { className?: string }) {
  const preview = useCart();
  const session = useSession();
  const live = useLiveCart();
  const quantity = (session ? live.lines : preview).reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const label =
    quantity === 0
      ? "Cart"
      : "Cart, " + quantity + (quantity === 1 ? " item" : " items");

  return (
    <Link
      to="/cart"
      aria-label={
        session && live.status === "loading"
          ? "Cart, loading"
          : session && live.status === "error"
            ? "Cart, refresh required"
            : label
      }
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-md px-2 font-semibold hover:bg-accent",
        className,
      )}
    >
      <span className="relative grid w-6 shrink-0 place-items-center">
        <ShoppingCart aria-hidden="true" className="size-5" />
        {quantity > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1.5 -right-1.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-clay px-0.5 text-[10px] leading-none font-bold text-white ring-2 ring-card tabular-nums"
          >
            {quantity > 99 ? "99+" : quantity}
          </span>
        )}
      </span>
    </Link>
  );
}
