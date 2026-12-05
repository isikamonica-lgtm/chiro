export const shopperSearchLabels = {
  "/products": "Search products",
  "/services": "Search services",
  "/errands": "Search errands",
};

export type ShopperSearchDestination =
  keyof typeof shopperSearchLabels | `/vendors/${string}`;
export function shopperSearchLabel(destination: ShopperSearchDestination) {
  return destination.startsWith("/vendors/")
    ? "Search this store"
    : shopperSearchLabels[destination as keyof typeof shopperSearchLabels];
}
