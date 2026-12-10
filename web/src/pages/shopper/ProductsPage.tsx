import { useBrowsingArea } from "@/features/shopper/browsing-area";
import { NearbyProductsPage } from "./NearbyProductsPage";

export function ProductsPage() {
  const area = useBrowsingArea();
  return <NearbyProductsPage key={area?.id ?? "all"} area={area} />;
}
