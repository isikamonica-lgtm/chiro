import { Store } from "lucide-react";
import { Link } from "react-router";
import { ProductPhoto } from "@/components/shared/ProductPhoto";
import {
  formatProductPrice,
  type ProductSummary,
} from "@/features/shopper/products";

export type CheckoutGroup = {
  id: number;
  name: string;
  subtotal: number;
  orderId?: number;
  status?: string;
  items: {
    id: number;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    image?: ProductSummary["image"];
  }[];
};
const orderStatusLabels: Record<string, string> = {
  PENDING: "Preparing",
  READY: "Ready for pickup",
  PICKED_UP: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export function CheckoutItems({
  groups,
}: {
  groups: readonly CheckoutGroup[];
}) {
  return (
    <section
      aria-labelledby="checkout-items"
      className="space-y-3 rounded-xl border bg-card p-4 sm:p-5"
    >
      <h2 id="checkout-items" className="font-heading text-xl font-bold">
        Your items by shop
      </h2>
      <p className="text-sm text-muted-foreground">
        Each shop prepares its items separately. Delivery times can differ
        between shops.
      </p>
      {groups.map((group) => (
        <section key={group.id} className="space-y-2 border-t pt-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <Store aria-hidden="true" className="size-4 shrink-0" />
            {group.name}
          </h3>
          {group.status && (
            <p className="text-sm font-semibold text-primary">
              {orderStatusLabels[group.status] ?? group.status}
            </p>
          )}
          <ul className="divide-y">
            {group.items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3">
                {item.image && (
                  <ProductPhoto
                    image={item.image}
                    className="size-12 shrink-0 rounded-md"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold wrap-anywhere">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.quantity} × {item.unit} ·{" "}
                    {formatProductPrice(item.unitPrice)} each
                  </p>
                </div>
                <strong className="text-right text-sm tabular-nums">
                  {formatProductPrice(item.lineTotal)}
                </strong>
              </li>
            ))}
          </ul>
          <p className="text-right text-sm font-semibold">
            Shop subtotal {formatProductPrice(group.subtotal)}
          </p>
          {group.orderId && (
            <Link
              to={`/account/orders?order=${group.orderId}`}
              className="inline-flex min-h-11 items-center text-sm font-semibold underline"
            >
              View order #{group.orderId}
            </Link>
          )}
        </section>
      ))}
    </section>
  );
}
