import featuredSampleProducts from "./featured-products.fixture.json";
import type { ProductPurchase } from "./purchase";
import { findStoreForProduct } from "./stores";
import { cachedLiveProduct } from "./live-products";

type ProductImage = {
  url: string;
  spritePosition?: string;
  fit?: "contain";
};

export type ProductMedia =
  | { kind: "image"; image: ProductImage; label?: string }
  | {
      kind: "video";
      url: string;
      poster?: string;
      label?: string;
      captions?: { url: string; language: string; label: string };
    };

export type ProductSummary = {
  id: string;
  name: string;
  vendor: string;
  vendorId?: string;
  source?: "live";
  apiId?: number;
  distanceKm?: number | null;
  locality: string;
  price: number;
  previousPrice?: number;
  unit: string;
  inStock: boolean;
  rating?: { score: number; count: number };
  image?: ProductImage;
};

export type SampleProduct = ProductSummary & {
  category: string;
  subcategory?: string;
  description?: string;
  purchase?: ProductPurchase;
  media?: readonly ProductMedia[];
  maxPerOrder?: number;
  availableQuantity?: number;
  addedAt?: string;
  isNew?: boolean;
  isBestSeller?: boolean;
};

const sampleInventory: readonly SampleProduct[] = [
  {
    id: "seasonal-fruit-basket",
    name: "Seasonal fruit basket",
    description: "An assortment of seasonal fruit for snacking or sharing.",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 350,
    previousPrice: 400,
    unit: "basket",
    inStock: true,
    maxPerOrder: 6,
    availableQuantity: 3,
    rating: { score: 4.7, count: 3 },
    addedAt: "2026-12-01",
    isBestSeller: true,
    category: "groceries-produce",
    subcategory: "fruits",
    image: { url: "/groceries-preview.webp", spritePosition: "100% 0%" },
  },
  {
    id: "fresh-vegetable-bundle",
    name: "Fresh vegetable bundle",
    description: "A bundle of fresh vegetables for everyday cooking.",
    vendor: "Market Greens",
    locality: "Nakuru CBD",
    price: 180,
    previousPrice: 220,
    unit: "bundle",
    inStock: true,
    maxPerOrder: 4,
    availableQuantity: 12,
    rating: { score: 4.6, count: 8 },
    addedAt: "2026-12-03",
    isNew: true,
    category: "groceries-produce",
    subcategory: "vegetables",
    image: { url: "/groceries-preview.webp", spritePosition: "0% 100%" },
  },
  {
    id: "pantry-staples-pack",
    name: "Pantry staples pack",
    description: "A pack of pantry staples for everyday meals.",
    vendor: "Corner Grocer",
    locality: "Milimani",
    price: 580,
    previousPrice: 650,
    unit: "pack",
    inStock: true,
    rating: { score: 4.8, count: 6 },
    addedAt: "2026-11-29",
    isBestSeller: true,
    category: "groceries-produce",
    subcategory: "pantry-staples",
    image: { url: "/groceries-preview.webp", spritePosition: "100% 100%" },
  },
  {
    id: "mixed-produce-box",
    name: "Mixed produce box",
    description: "A mixed box of fresh produce.",
    vendor: "Corner Grocer",
    locality: "Milimani",
    price: 460,
    previousPrice: 520,
    unit: "box",
    inStock: false,
    rating: { score: 4.5, count: 4 },
    addedAt: "2026-11-30",
    category: "groceries-produce",
    image: { url: "/groceries-preview.webp", spritePosition: "0% 0%" },
  },
  {
    id: "countertop-blender",
    name: "Countertop blender",
    description:
      "A countertop blender with a clear blending jar, a second jar and a dial for speed control. The gallery includes close-up photos and a short product preview.",
    vendor: "Town Appliances",
    locality: "Nakuru CBD",
    price: 4800,
    previousPrice: 5400,
    unit: "item",
    inStock: true,
    availableQuantity: 7,
    maxPerOrder: 2,
    rating: { score: 4.6, count: 5 },
    addedAt: "2026-12-02",
    isNew: true,
    category: "electronics-appliances",
    subcategory: "home-appliances",
    image: { url: "/category-blender.webp", fit: "contain" },
    media: [
      {
        kind: "image",
        image: { url: "/category-blender.webp", fit: "contain" },
        label: "Countertop blender and both jars",
      },
      {
        kind: "image",
        image: { url: "/sample-inventory/blender-jar.webp", fit: "contain" },
        label: "Blending jar and lid",
      },
      {
        kind: "image",
        image: {
          url: "/sample-inventory/blender-controls.webp",
          fit: "contain",
        },
        label: "Speed dial and control buttons",
      },
      {
        kind: "image",
        image: {
          url: "/sample-inventory/blender-accessory.webp",
          fit: "contain",
        },
        label: "Second blending jar",
      },
      {
        kind: "image",
        image: { url: "/sample-inventory/blender-base.webp", fit: "contain" },
        label: "Blender motor base",
      },
      {
        kind: "video",
        url: "/sample-inventory/blender-preview.mp4",
        poster: "/category-blender.webp",
        label: "Silent countertop blender preview",
      },
    ],
  },
  {
    id: "loose-rice",
    name: "Loose rice",
    description:
      "Loose white rice from the bulk bin. Choose 500 g, 1 kg, 2 kg or 3 kg, then choose how many portions of that size to buy.",
    vendor: "Corner Grocer",
    locality: "Milimani",
    price: 300,
    unit: "kg",
    inStock: true,
    availableQuantity: 18_000,
    maxPerOrder: 10_000,
    rating: { score: 4.7, count: 6 },
    purchase: { kind: "weight", sizes: [500, 1000, 2000, 3000] },
    category: "groceries-produce",
    subcategory: "pantry-staples",
    image: { url: "/groceries-preview.webp", spritePosition: "100% 100%" },
  },
  {
    id: "packed-rice",
    name: "Packed rice",
    description: "Rice sold in sealed bags. Choose your preferred bag size.",
    vendor: "Corner Grocer",
    locality: "Milimani",
    price: 160,
    previousPrice: 180,
    unit: "500 g bag",
    inStock: true,
    rating: { score: 4.8, count: 6 },
    purchase: {
      kind: "packs",
      options: [
        {
          id: "500g",
          label: "500 g bag",
          price: 160,
          previousPrice: 180,
          availableQuantity: 8,
          maxPerOrder: 6,
        },
        {
          id: "1kg",
          label: "1 kg bag",
          price: 310,
          previousPrice: 350,
          availableQuantity: 4,
          maxPerOrder: 6,
        },
        { id: "2kg", label: "2 kg bag", price: 600, availableQuantity: 0 },
      ],
    },
    category: "groceries-produce",
    subcategory: "pantry-staples",
    image: { url: "/groceries-preview.webp", spritePosition: "100% 100%" },
  },
  {
    id: "drinking-water-by-the-litre",
    name: "Drinking water by the litre",
    description:
      "Drinking water sold as a refill. Choose the refill size for your container, from 500 mL to 3 L.",
    vendor: "Neighbourhood Water Shop",
    locality: "Nakuru CBD",
    price: 12,
    unit: "L",
    inStock: true,
    availableQuantity: 12_000,
    maxPerOrder: 5_000,
    purchase: { kind: "volume", sizes: [500, 1000, 2000, 3000] },
    category: "water-drinks",
    subcategory: "drinking-water",
    image: { url: "/featured-essentials.webp", spritePosition: "0% 0%" },
  },
  {
    id: "bottled-water-multipack",
    name: "Bottled water multipack",
    description:
      "Sealed drinking water sold in packs. Choose a pack by bottle size and how many bottles it contains.",
    vendor: "Neighbourhood Water Shop",
    locality: "Nakuru CBD",
    price: 240,
    previousPrice: 280,
    unit: "6 × 500 mL",
    inStock: true,
    rating: { score: 4.5, count: 4 },
    purchase: {
      kind: "packs",
      options: [
        {
          id: "6x500ml",
          label: "6 × 500 mL",
          price: 240,
          previousPrice: 280,
          availableQuantity: 8,
          maxPerOrder: 5,
        },
        {
          id: "12x500ml",
          label: "12 × 500 mL",
          price: 450,
          availableQuantity: 3,
          maxPerOrder: 5,
        },
        { id: "6x1l", label: "6 × 1 L", price: 510, availableQuantity: 0 },
      ],
    },
    category: "water-drinks",
    subcategory: "drinking-water",
    image: { url: "/featured-essentials.webp", spritePosition: "0% 0%" },
  },
  ...featuredSampleProducts,
];

// Adapt legacy fixture names once; consumers use the stable store ID.
export const sampleProducts: readonly SampleProduct[] = sampleInventory.map(
  (product) => ({
    ...product,
    vendorId: product.vendorId ?? findStoreForProduct(product)?.id,
  }),
);

export function findProduct(id: string | undefined) {
  return (
    sampleProducts.find((product) => product.id === id) ?? cachedLiveProduct(id)
  );
}
export function productDetailsPath(id: string) {
  const live = /^live-(\d+)$/.exec(id);
  return live
    ? `/products/live/${live[1]}`
    : `/products/${encodeURIComponent(id)}`;
}

const priceFormat = new Intl.NumberFormat("en-KE", {
  maximumFractionDigits: 2,
});

export function formatProductAmount(price: number) {
  return priceFormat.format(price);
}

export function formatProductPrice(price: number) {
  return `KSh ${formatProductAmount(price)}`;
}
