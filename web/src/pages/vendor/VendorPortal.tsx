import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  Package,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { PortalShell } from "@/components/portals/PortalShell";
import {
  formatProductPrice,
  type ProductSummary,
} from "@/features/shopper/products";

const vendorProducts: ProductSummary[] = [
  {
    id: "seasonal-fruit-basket",
    name: "Seasonal fruit basket",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 350,
    previousPrice: 400,
    unit: "basket",
    inStock: true,
    rating: { score: 4.7, count: 12 },
    image: { url: "/groceries-preview.webp", spritePosition: "100% 0%" },
  },
  {
    id: "fresh-vegetable-bundle",
    name: "Fresh vegetable bundle",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 180,
    previousPrice: 220,
    unit: "bundle",
    inStock: true,
    rating: { score: 4.6, count: 8 },
    image: { url: "/groceries-preview.webp", spritePosition: "0% 100%" },
  },
  {
    id: "ripe-bananas",
    name: "Ripe bananas",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 95,
    unit: "bunch",
    inStock: true,
    image: { url: "/groceries-preview.webp", spritePosition: "100% 0%" },
  },
  {
    id: "seasonal-mangoes",
    name: "Seasonal mangoes",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 160,
    unit: "kg",
    inStock: true,
    image: { url: "/groceries-preview.webp", spritePosition: "100% 0%" },
  },
  {
    id: "sukuma-wiki",
    name: "Sukuma wiki",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 45,
    unit: "bunch",
    inStock: true,
    image: { url: "/groceries-preview.webp", spritePosition: "0% 100%" },
  },
  {
    id: "fresh-tomatoes",
    name: "Fresh tomatoes",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 120,
    unit: "kg",
    inStock: true,
    image: { url: "/groceries-preview.webp", spritePosition: "0% 100%" },
  },
];
const salesByHour = [
  { time: "8–10 AM", value: 34 },
  { time: "10 AM–12 PM", value: 58 },
  { time: "12–2 PM", value: 82 },
  { time: "2–4 PM", value: 68 },
  { time: "4–6 PM", value: 94 },
  { time: "6–8 PM", value: 49 },
];
const productPerformance = [
  { name: "Seasonal fruit basket", orders: 48, revenue: 16800, trend: "+18%" },
  { name: "Fresh vegetable bundle", orders: 42, revenue: 7560, trend: "+12%" },
  { name: "Ripe bananas", orders: 35, revenue: 3325, trend: "+8%" },
  { name: "Seasonal mangoes", orders: 27, revenue: 4320, trend: "+5%" },
];
const money = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

export function VendorPortal() {
  const location = useLocation();
  const page = location.pathname.endsWith("/products")
    ? "products"
    : location.pathname.endsWith("/insights")
      ? "insights"
      : "overview";
  const [stock, setStock] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(vendorProducts.map((p) => [p.id, p.inStock])),
  );
  const [search, setSearch] = useState("");
  const products = useMemo(
    () =>
      vendorProducts.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [search],
  );
  const inStockCount = Object.values(stock).filter(Boolean).length;
  const nav = [
    { to: "/vendor", label: "Overview", end: true },
    { to: "/vendor/products", label: "Products" },
    { to: "/vendor/media", label: "Photos & media" },
    { to: "/vendor/insights", label: "Insights" },
  ];

  return (
    <PortalShell
      section="Vendor"
      title={
        page === "products"
          ? "Products"
          : page === "insights"
            ? "Store insights"
            : "Store overview"
      }
      subtitle={
        page === "insights"
          ? "Sample insights until real sales reporting is connected."
          : "Overview preview. Manage live listings in Products."
      }
      nav={nav}
    >
      {page === "overview" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              icon={<ShoppingBag className="size-4" />}
              label="Orders this month"
              value="152"
              note="+12% compared with last month"
            />
            <Metric
              icon={<TrendingUp className="size-4" />}
              label="Sales this month"
              value="KSh 86,450"
              note="Sample dashboard figure"
            />
            <Metric
              icon={<Package className="size-4" />}
              label="Sample products"
              value={String(vendorProducts.length)}
              note={`${inStockCount} currently in stock`}
            />
            <Metric
              icon={<Boxes className="size-4" />}
              label="Awaiting fulfilment"
              value="8"
              note="Orders to prepare"
            />
          </div>
          <div className="mt-8 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Sample catalogue preview</h2>
              <p className="mt-0.5 text-xs text-[#829087]">
                Open Products to see and update your real catalogue.
              </p>
            </div>
            <Link
              to="/vendor/products"
              className="text-xs font-semibold text-forest hover:underline"
            >
              Manage products →
            </Link>
          </div>
          <ProductTable
            products={vendorProducts.slice(0, 4)}
            stock={stock}
            setStock={setStock}
            compact
          />
          <div className="mt-8 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Recent orders</h2>
              <p className="mt-0.5 text-xs text-[#829087]">
                Orders that need your attention.
              </p>
            </div>
            <span className="text-xs text-[#829087]">
              8 awaiting fulfilment
            </span>
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#e5eae3] bg-white">
            <table className="w-full min-w-162.5 text-left text-xs">
              <thead className="bg-[#f7f9f6] text-[10px] uppercase tracking-wider text-[#849087]">
                <tr>
                  {["Order", "Items", "Placed", "Total", "Status"].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  [
                    "CH-10512",
                    "Fruit basket × 2",
                    "Today, 11:42 AM",
                    "KSh 700",
                    "Ready to pack",
                  ],
                  [
                    "CH-10508",
                    "Vegetable bundle × 1",
                    "Today, 10:18 AM",
                    "KSh 180",
                    "Preparing",
                  ],
                  [
                    "CH-10499",
                    "Mangoes × 2 kg",
                    "Today, 9:50 AM",
                    "KSh 320",
                    "Ready for pickup",
                  ],
                ].map((row) => (
                  <tr key={row[0]} className="border-t border-[#edf0eb]">
                    {row.map((cell, i) => (
                      <td
                        key={i}
                        className={`px-4 py-3 ${i === 0 || i === 3 ? "font-semibold" : ""}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {page === "products" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5eae3] bg-white p-4">
            <div>
              <p className="text-sm font-semibold">Your product catalogue</p>
              <p className="mt-0.5 text-xs text-[#829087]">
                Update stock availability and review your listed products.
              </p>
            </div>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products..."
              className="h-9 w-full rounded-lg border border-[#dfe5dc] bg-white px-3 text-xs outline-none focus:border-[#78977e] sm:w-64"
            />
          </div>
          <ProductTable products={products} stock={stock} setStock={setStock} />
        </>
      )}
      {page === "insights" && (
        <>
          <div className="mb-4 rounded-xl border border-[#dce8d9] bg-[#f0f6ee] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-forest">
              <BarChart3 className="size-4" /> Trading recommendations
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#64776a]">
              Based on the sample sales activity shown below, customer demand is
              strongest between <b>4–6 PM</b>, followed by <b>12–2 PM</b>.
              Consider preparing popular items before these periods. Replace
              this demo data with your real order history for reliable
              recommendations.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric
              icon={<ShoppingBag className="size-4" />}
              label="Units sold"
              value="152"
              note="Sample reporting period"
            />
            <Metric
              icon={<TrendingUp className="size-4" />}
              label="Top product"
              value="Fruit basket"
              note="48 sample orders"
            />
            <Metric
              icon={<ArrowUpRight className="size-4" />}
              label="Average order value"
              value="KSh 569"
              note="Sample estimate"
            />
          </div>
          <div className="mt-7 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
            <section className="rounded-xl border border-[#e5eae3] bg-white p-4 sm:p-5">
              <div>
                <h2 className="text-sm font-bold">Best time to trade</h2>
                <p className="mt-1 text-xs text-[#829087]">
                  Relative order activity by time of day · sample data
                </p>
              </div>
              <div className="mt-6 space-y-4">
                {salesByHour.map((item) => (
                  <div
                    key={item.time}
                    className="grid grid-cols-[90px_1fr_35px] items-center gap-3"
                  >
                    <span className="text-[11px] text-[#718076]">
                      {item.time}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#edf1eb]">
                      <div
                        className="h-full rounded-full bg-[#4c8060]"
                        style={{ width: `${item.value}%` }}
                      />
                    </div>
                    <span className="text-right text-[11px] font-semibold">
                      {item.value}%
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-5 rounded-lg bg-[#f7f9f6] p-3 text-[11px] leading-relaxed text-[#758278]">
                Tip: stock up on fast-moving produce before the evening peak and
                keep your product availability accurate throughout the day.
              </p>
            </section>
            <section className="rounded-xl border border-[#e5eae3] bg-white p-4 sm:p-5">
              <h2 className="text-sm font-bold">Product performance</h2>
              <p className="mt-1 text-xs text-[#829087]">
                Products with the most sample orders.
              </p>
              <div className="mt-4 space-y-4">
                {productPerformance.map((item, index) => (
                  <div
                    key={item.name}
                    className="border-b border-[#edf0eb] pb-3 last:border-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#edf3eb] text-[10px] font-bold text-[#477252]">
                          {index + 1}
                        </span>
                        <div>
                          <p className="text-xs font-semibold">{item.name}</p>
                          <p className="mt-0.5 text-[10px] text-[#829087]">
                            {item.orders} orders
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#28744e]">
                        <ArrowUpRight className="size-3" />
                        {item.trend}
                      </span>
                    </div>
                    <p className="mt-2 pl-8 text-xs font-semibold">
                      {money(item.revenue)} revenue
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </PortalShell>
  );
}
function Metric({
  icon,
  label,
  value,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-[#e5eae3] bg-white p-4">
      <div className="flex items-center gap-2 text-[#748278]">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] text-[#8a968d]">{note}</p>
    </div>
  );
}
function ProductTable({
  products,
  stock,
  setStock,
  compact = false,
}: {
  products: ProductSummary[];
  stock: Record<string, boolean>;
  setStock: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  compact?: boolean;
}) {
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-[#e5eae3] bg-white">
      <table className="w-full min-w-155 text-left text-xs">
        <thead className="bg-[#f7f9f6] text-[10px] uppercase tracking-wider text-[#849087]">
          <tr>
            {["Product", "Price", "Rating", "Availability", ""].map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-t border-[#edf0eb]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f3f5f1]">
                    <ProductImage product={product} />
                  </div>
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="mt-0.5 text-[10px] text-[#829087]">
                      {product.vendor} · {product.locality}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 font-semibold">
                {formatProductPrice(product.price)}{" "}
                <span className="font-normal text-[#829087]">
                  / {product.unit}
                </span>
              </td>
              <td className="px-4 py-3">
                {product.rating
                  ? `★ ${product.rating.score.toFixed(1)} (${product.rating.count})`
                  : "New"}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${stock[product.id] ? "bg-[#eaf5ed] text-[#28744e]" : "bg-[#fbeeee] text-[#a44a42]"}`}
                >
                  {stock[product.id] ? "In stock" : "Out of stock"}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() =>
                    setStock((current) => ({
                      ...current,
                      [product.id]: !current[product.id],
                    }))
                  }
                  className="rounded-md border border-[#dfe5dc] px-2.5 py-1.5 text-[10px] font-semibold text-[#526258] hover:bg-[#f7f9f6]"
                >
                  {stock[product.id] ? "Mark out" : "Restock"}
                </button>
              </td>
            </tr>
          ))}
          {products.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-[#829087]">
                No products match your search.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {compact && (
        <div className="border-t border-[#edf0eb] px-4 py-2 text-[10px] text-[#829087]">
          Showing {products.length} of {vendorProducts.length} products
        </div>
      )}
    </div>
  );
}
function ProductImage({ product }: { product: ProductSummary }) {
  if (!product.image) return <Package className="size-5 text-[#91a095]" />;
  if (product.image.spritePosition)
    return (
      <span
        className="size-full bg-cover bg-no-repeat"
        style={{
          backgroundImage: `url(${product.image.url})`,
          backgroundPosition: product.image.spritePosition,
          backgroundSize: "200% 200%",
        }}
      />
    );
  return (
    <img src={product.image.url} alt="" className="size-full object-contain" />
  );
}
