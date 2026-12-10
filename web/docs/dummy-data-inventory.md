# Chiro platform dummy inventory and data structures

**Document date:** 10 December 2026

**Frontend snapshot:** current local working tree, audited on 10 December 2026

**Development API snapshot:** 5 December 2026; historical, not re-queried for this document

**Repository sync:** main updated to f87f73e on 10 December 2026; backend cart/detail/unit changes below reflect that code

[Certain] This document describes what the existing Chiro components display and the data behind them. It is a sharing reference, not a seed script or a declaration that every preview feature is connected to the backend. The local working tree includes uncommitted live-cart work. Product/provider/tasker names, ratings, biographies and prices in frontend fixtures are illustrative. No passwords, tokens, private accounts or real customer addresses are exported.

## Contents

- [1. Inventory summary](#1-inventory-summary)
- [2. Conventions and relationships](#2-conventions-and-relationships)
- [3. Categories and subcategories](#3-categories-and-subcategories)
- [4. Product inventory and structures](#4-product-inventory-and-structures)
- [5. Stores and store owners](#5-stores-and-store-owners)
- [6. Services and service providers](#6-services-and-service-providers)
- [7. Tasker profiles and errands](#7-tasker-profiles-and-errands)
- [8. Development API snapshot](#8-development-api-snapshot)
- [9. Location data](#9-location-data)
- [10. Reviews and media](#10-reviews-and-media)
- [11. Service requests and quotes](#11-service-requests-and-quotes)
- [12. Accounts and supporting collections](#12-accounts-and-supporting-collections)
- [13. Cart, checkout and delivery](#13-cart-checkout-and-delivery)
- [14. Component-to-data map](#14-component-to-data-map)
- [15. Handoff boundaries and maintenance](#15-handoff-boundaries-and-maintenance)
- [Appendix. Complete frontend fixture inventory](#appendix-complete-frontend-fixture-inventory)

## 1. Inventory summary

| Dataset                             | Count | Source / status                                        |
| ----------------------------------- | ----- | ------------------------------------------------------ |
| Demo products                       | 35    | products.ts + featured-products.fixture.json           |
| Demo store profiles                 | 5     | stores.ts; every demo product resolves to one store    |
| Demo services                       | 16    | services.fixture.json                                  |
| Service providers                   | 16    | Provider objects embedded in service records           |
| Demo tasker profiles                | 8     | taskers.ts; illustrative people, not bookable profiles |
| Errand types                        | 6     | errands.ts; request/review preview                     |
| Product categories                  | 8     | Navigation taxonomy; some are empty                    |
| Service categories                  | 4     | Four listings in each category                         |
| Written review entries              | 24    | reviews.ts across 5 products                           |
| Historical development API products | 8     | Public TEST records captured on 5 December             |
| Historical development locations    | 14    | Public hierarchy captured on 5 December                |

[Certain] The 35 frontend products and eight development API products are separate populations. Do not combine them into a live stock count or send a frontend fixture string ID to a backend endpoint expecting a numeric product ID.

## 2. Conventions and relationships

| Area         | Rule                                                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Currency     | KSh/KES. UI fixture prices are numbers; backend Decimal prices and totals arrive as decimal strings.                                         |
| IDs          | Demo records use stable strings. Backend products/vendors/users/locations use integers. Frontend live product identity is live-<numeric ID>. |
| Products     | Product → store/vendor and category; store → optional owner and visit information.                                                           |
| Services     | Service → provider and category. A starting price is not an accepted payable quote.                                                          |
| Taskers      | Tasker profile → supported errand type IDs. A displayed tasker is not the same record as an assigned product-delivery order.                 |
| Media        | Local /... paths and reused crop images are intentional placeholders. Optional media are not proof of a configured upload service.           |
| Dates        | Calendar dates use YYYY-MM-DD. Expiry/API timestamps use ISO timestamps. Scheduled service preferences use Africa/Nairobi time.              |
| Availability | Missing fixture stock means not supplied, not zero. Live cart stock is enforced by the API.                                                  |
| Ratings      | Fixture rating score/count is a sample summary and need not equal the number of written review fixtures.                                     |
| Nearby       | About 3 km straight-line from the selected neighbourhood centre. Widening includes farther product results, nearest first.                   |

## 3. Categories and subcategories

Source: [`categories.fixture.json`](../src/features/browse/categories.fixture.json).

### Products

| Category                 | Slug                   | Subcategories: label → slug                                                        | Demo listings |
| ------------------------ | ---------------------- | ---------------------------------------------------------------------------------- | ------------- |
| Groceries & Produce      | groceries-produce      | Fruits → fruits; Vegetables → vegetables; Pantry staples → pantry-staples          | 12            |
| Water & Drinks           | water-drinks           | Drinking water → drinking-water; Juices & soft drinks → juices-soft-drinks         | 12            |
| Prepared Food & Bakery   | prepared-food-bakery   | Ready meals → ready-meals; Bread & pastries → bread-pastries                       | 0             |
| Household Essentials     | household-essentials   | Cleaning supplies → cleaning-supplies; Paper goods → paper-goods                   | 10            |
| Electronics & Appliances | electronics-appliances | Home appliances → home-appliances; Electronic accessories → electronic-accessories | 1             |
| Home & Hardware          | home-hardware          | Tools & supplies → tools-supplies; Home & kitchen → home-kitchen                   | 0             |
| Clothing & Personal Care | clothing-personal-care | Clothing → clothing; Personal care → personal-care                                 | 0             |
| School & Office Supplies | school-office-supplies | School supplies → school-supplies; Office stationery → office-stationery           | 0             |

### Services

| Category                    | Slug                      | Subcategories: label → slug                                          | Demo listings |
| --------------------------- | ------------------------- | -------------------------------------------------------------------- | ------------- |
| Laundry & dry cleaning      | laundry-dry-cleaning      | Wash & fold → wash-fold; Dry cleaning → dry-cleaning                 | 4             |
| Electronics repair          | electronics-repair        | Phone repair → phone-repair; Appliance repair → appliance-repair     | 4             |
| Home repairs & installation | home-repairs-installation | Plumbing → plumbing; Appliance installation → appliance-installation | 4             |
| Cleaning                    | cleaning                  | House cleaning → house-cleaning; Carpet cleaning → carpet-cleaning   | 4             |

The category and subcategory shape uses label, slug, optional description and optional image. Categories additionally contain subcategories. Example:

```json
{
  "label": "Groceries & Produce",
  "slug": "groceries-produce",
  "description": "Find fresh produce and everyday pantry essentials from shops in your area.",
  "image": {
    "url": "/groceries-preview.webp",
    "spritePosition": "0% 0%"
  },
  "subcategories": [
    {
      "label": "Fruits",
      "slug": "fruits",
      "description": "Browse bananas, mangoes, avocados and other seasonal fruit.",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 0%"
      }
    },
    {
      "label": "Vegetables",
      "slug": "vegetables",
      "description": "Find sukuma wiki, tomatoes, onions and other vegetables for everyday meals.",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "0% 100%"
      }
    },
    {
      "label": "Pantry staples",
      "slug": "pantry-staples",
      "description": "Stock up on rice, beans, maize flour and other kitchen staples.",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      }
    }
  ]
}
```

[Certain] The backend category model currently supplies flat id/name records, not the complete slug/subcategory/image tree. The frontend maps matching names to slugs, otherwise uses api-<id>. Navigation coverage does not mean inventory exists in every category.

## 4. Product inventory and structures

Sources: [`products.ts`](../src/features/shopper/products.ts) and [`featured-products.fixture.json`](../src/features/shopper/featured-products.fixture.json).

| Product ID                  | Name                        | Store ID                 | Category / subcategory                   | Price / unit            | Availability / stock             |
| --------------------------- | --------------------------- | ------------------------ | ---------------------------------------- | ----------------------- | -------------------------------- |
| seasonal-fruit-basket       | Seasonal fruit basket       | market-greens            | groceries-produce / fruits               | KSh 350 / basket        | In stock; 3 (see unit rules)     |
| fresh-vegetable-bundle      | Fresh vegetable bundle      | market-greens            | groceries-produce / vegetables           | KSh 180 / bundle        | In stock; 12 (see unit rules)    |
| pantry-staples-pack         | Pantry staples pack         | corner-grocer            | groceries-produce / pantry-staples       | KSh 580 / pack          | In stock; count not supplied     |
| mixed-produce-box           | Mixed produce box           | corner-grocer            | groceries-produce                        | KSh 460 / box           | Out of stock; count not supplied |
| countertop-blender          | Countertop blender          | town-appliances          | electronics-appliances / home-appliances | KSh 4,800 / item        | In stock; 7 (see unit rules)     |
| loose-rice                  | Loose rice                  | corner-grocer            | groceries-produce / pantry-staples       | KSh 300 / kg            | In stock; 18000 (see unit rules) |
| packed-rice                 | Packed rice                 | corner-grocer            | groceries-produce / pantry-staples       | KSh 160 / 500 g bag     | In stock; count not supplied     |
| drinking-water-by-the-litre | Drinking water by the litre | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 12 / L              | In stock; 12000 (see unit rules) |
| bottled-water-multipack     | Bottled water multipack     | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 240 / 6 × 500 mL    | In stock; count not supplied     |
| ripe-bananas                | Ripe bananas                | market-greens            | groceries-produce / fruits               | KSh 95 / bunch          | In stock; count not supplied     |
| seasonal-mangoes            | Seasonal mangoes            | market-greens            | groceries-produce / fruits               | KSh 160 / kg            | In stock; count not supplied     |
| sukuma-wiki                 | Sukuma wiki                 | market-greens            | groceries-produce / vegetables           | KSh 45 / bunch          | In stock; count not supplied     |
| fresh-tomatoes              | Fresh tomatoes              | market-greens            | groceries-produce / vegetables           | KSh 120 / kg            | In stock; count not supplied     |
| dried-red-beans             | Dried red beans             | market-greens            | groceries-produce / pantry-staples       | KSh 190 / kg            | In stock; count not supplied     |
| maize-flour                 | Maize flour                 | market-greens            | groceries-produce / pantry-staples       | KSh 160 / 2 kg bag      | In stock; count not supplied     |
| dishwashing-liquid          | Dishwashing liquid          | home-basics              | household-essentials / cleaning-supplies | KSh 180 / 500 mL bottle | In stock; count not supplied     |
| laundry-detergent           | Laundry detergent           | home-basics              | household-essentials / cleaning-supplies | KSh 320 / 1 L bottle    | In stock; count not supplied     |
| surface-cleaner             | Multi-surface cleaner       | home-basics              | household-essentials / cleaning-supplies | KSh 295 / 500 mL bottle | In stock; count not supplied     |
| cleaning-cloths             | Microfibre cleaning cloths  | home-basics              | household-essentials / cleaning-supplies | KSh 180 / pack          | In stock; count not supplied     |
| kitchen-sponges             | Kitchen sponges             | home-basics              | household-essentials / cleaning-supplies | KSh 95 / pack           | In stock; count not supplied     |
| toilet-tissue               | Toilet tissue               | home-basics              | household-essentials / paper-goods       | KSh 290 / 4-roll pack   | In stock; count not supplied     |
| kitchen-paper               | Kitchen paper rolls         | home-basics              | household-essentials / paper-goods       | KSh 255 / 2-roll pack   | In stock; count not supplied     |
| facial-tissues              | Facial tissues              | home-basics              | household-essentials / paper-goods       | KSh 145 / box           | In stock; count not supplied     |
| table-napkins               | Table napkins               | home-basics              | household-essentials / paper-goods       | KSh 135 / pack          | In stock; count not supplied     |
| household-paper-pack        | Household paper pack        | home-basics              | household-essentials / paper-goods       | KSh 540 / bundle        | In stock; count not supplied     |
| drinking-water-refill       | Drinking water refill       | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 120 / 20 L refill   | In stock; count not supplied     |
| mineral-water-500ml         | Mineral water               | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 40 / 500 mL bottle  | In stock; count not supplied     |
| bottled-water-1l            | Bottled water               | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 65 / 1 L bottle     | In stock; count not supplied     |
| family-drinking-water       | Family drinking water       | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 230 / 5 L bottle    | In stock; count not supplied     |
| bottled-water-pack          | Bottled water pack          | neighbourhood-water-shop | water-drinks / drinking-water            | KSh 220 / 6-bottle pack | In stock; count not supplied     |
| orange-juice                | Orange juice                | neighbourhood-water-shop | water-drinks / juices-soft-drinks        | KSh 150 / 300 mL bottle | In stock; count not supplied     |
| mango-juice                 | Mango juice                 | neighbourhood-water-shop | water-drinks / juices-soft-drinks        | KSh 170 / 300 mL bottle | In stock; count not supplied     |
| passion-fruit-juice         | Passion fruit juice         | neighbourhood-water-shop | water-drinks / juices-soft-drinks        | KSh 180 / 300 mL bottle | In stock; count not supplied     |
| tropical-juice-blend        | Tropical juice blend        | neighbourhood-water-shop | water-drinks / juices-soft-drinks        | KSh 210 / 500 mL bottle | In stock; count not supplied     |
| juice-duo                   | Orange and mango juice duo  | neighbourhood-water-shop | water-drinks / juices-soft-drinks        | KSh 330 / 2-bottle pack | In stock; count not supplied     |

### Product field dictionary

| Field                           | Type / presence                         | Purpose                                                                            |
| ------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| id                              | string; required                        | Stable fixture identity.                                                           |
| name, vendor, locality          | string; required                        | Title, supplier and area labels.                                                   |
| vendorId                        | string; resolved by adapter             | Joins the product to a demo store.                                                 |
| category / subcategory          | string / optional string                | Navigation slugs.                                                                  |
| price / previousPrice           | number / optional number                | Current and optional crossed-out price.                                            |
| unit                            | string; required                        | What the displayed price buys.                                                     |
| inStock                         | boolean; required                       | Preview availability flag.                                                         |
| availableQuantity / maxPerOrder | optional number                         | Legacy preview stock and cap; units depend on purchase.kind. Live uses stock only. |
| rating                          | optional { score, count }               | Sample rating summary.                                                             |
| image                           | optional { url, spritePosition?, fit? } | Thumbnail/crop; fit supports contain.                                              |
| media                           | optional image/video array              | Detail gallery.                                                                    |
| purchase                        | optional weight/volume/packs object     | Legacy preview-only options below.                                                 |
| description                     | optional string                         | Product detail copy.                                                               |
| addedAt                         | optional date string                    | Preview newest-first sorting.                                                      |
| isNew / isBestSeller            | optional boolean                        | Preview promotion filters; absent means not flagged.                               |
| source / apiId / distanceKm     | live adapter fields                     | source=live, numeric backend identity and nullable measured distance.              |

A complete ordinary demo product example:

```json
{
  "id": "seasonal-fruit-basket",
  "name": "Seasonal fruit basket",
  "description": "An assortment of seasonal fruit for snacking or sharing.",
  "vendor": "Market Greens",
  "locality": "Nakuru CBD",
  "price": 350,
  "previousPrice": 400,
  "unit": "basket",
  "inStock": true,
  "maxPerOrder": 6,
  "availableQuantity": 3,
  "rating": {
    "score": 4.7,
    "count": 3
  },
  "addedAt": "2026-12-01",
  "isBestSeller": true,
  "category": "groceries-produce",
  "subcategory": "fruits",
  "image": {
    "url": "/groceries-preview.webp",
    "spritePosition": "100% 0%"
  },
  "vendorId": "market-greens"
}
```

### Legacy preview buying options

[Certain] These existing preview objects are not Vin’s agreed live model. For weight previews, price is per kg and stock/caps are grams; for volume previews, price is per litre and stock/caps are millilitres. Pack previews have option-specific prices/stock. These values must not be copied directly into live stock.

#### Loose rice (`loose-rice`)

```json
{
  "id": "loose-rice",
  "price": 300,
  "unit": "kg",
  "availableQuantity": 18000,
  "maxPerOrder": 10000,
  "purchase": {
    "kind": "weight",
    "sizes": [500, 1000, 2000, 3000]
  }
}
```

#### Packed rice (`packed-rice`)

```json
{
  "id": "packed-rice",
  "price": 160,
  "unit": "500 g bag",
  "purchase": {
    "kind": "packs",
    "options": [
      {
        "id": "500g",
        "label": "500 g bag",
        "price": 160,
        "previousPrice": 180,
        "availableQuantity": 8,
        "maxPerOrder": 6
      },
      {
        "id": "1kg",
        "label": "1 kg bag",
        "price": 310,
        "previousPrice": 350,
        "availableQuantity": 4,
        "maxPerOrder": 6
      },
      {
        "id": "2kg",
        "label": "2 kg bag",
        "price": 600,
        "availableQuantity": 0
      }
    ]
  }
}
```

#### Drinking water by the litre (`drinking-water-by-the-litre`)

```json
{
  "id": "drinking-water-by-the-litre",
  "price": 12,
  "unit": "L",
  "availableQuantity": 12000,
  "maxPerOrder": 5000,
  "purchase": {
    "kind": "volume",
    "sizes": [500, 1000, 2000, 3000]
  }
}
```

#### Bottled water multipack (`bottled-water-multipack`)

```json
{
  "id": "bottled-water-multipack",
  "price": 240,
  "unit": "6 × 500 mL",
  "purchase": {
    "kind": "packs",
    "options": [
      {
        "id": "6x500ml",
        "label": "6 × 500 mL",
        "price": 240,
        "previousPrice": 280,
        "availableQuantity": 8,
        "maxPerOrder": 5
      },
      {
        "id": "12x500ml",
        "label": "12 × 500 mL",
        "price": 450,
        "availableQuantity": 3,
        "maxPerOrder": 5
      },
      {
        "id": "6x1l",
        "label": "6 × 1 L",
        "price": 510,
        "availableQuantity": 0
      }
    ]
  }
}
```

### Agreed live selling-unit rule

| Offer              | Stored price / unit  | Buyer choice  | Cart interpretation                       |
| ------------------ | -------------------- | ------------- | ----------------------------------------- |
| Rice at KSh 300/kg | KSh 150 / 500 g      | 1 kg          | quantity=2 for the same numeric productId |
| Rice at KSh 300/kg | KSh 150 / 500 g      | 2 kg          | quantity=4; stock counts 500 g portions   |
| 1 L water bottle   | Price per 1 L bottle | Three bottles | quantity=3 for the 1 L productId          |
| 2 L water bottle   | Price per 2 L bottle | One bottle    | quantity=1 for a different productId      |

[Certain] Stock is the live quantity limit; there is no max-per-order field. A stock of 20 for a 500 g product represents 10 kg. The API accepts whole-number quantities, not 0.5 kg. The live UI recognizes plain g/kg/mL/L unit labels for amount shortcuts; different bottle sizes retain separate product identity.

## 5. Stores and store owners

Source: [`stores.ts`](../src/features/shopper/stores.ts). Public-store previews are separate from private vendor applications.

| Store ID                 | Business                 | Locality   | Owner supplied | Visit information                                                         |
| ------------------------ | ------------------------ | ---------- | -------------- | ------------------------------------------------------------------------- |
| corner-grocer            | Corner Grocer            | Milimani   | Samuel Otieno  | Milimani, Nakuru; Mon–Sat, 8:00 am–6:00 pm; Available at the shop counter |
| market-greens            | Market Greens            | Nakuru CBD | Not supplied   | Nakuru CBD; Mon–Sat, 7:00 am–5:00 pm; Available at the produce counter    |
| neighbourhood-water-shop | Neighbourhood Water Shop | Nakuru CBD | Not supplied   | Refills available at the shop                                             |
| town-appliances          | Town Appliances          | Nakuru CBD | Not supplied   | Not supplied                                                              |
| home-basics              | Home Basics              | Milimani   | Not supplied   | Not supplied                                                              |

The richest existing store record demonstrates the owner and visit structure:

```json
{
  "id": "corner-grocer",
  "vendor": "Corner Grocer",
  "locality": "Milimani",
  "description": "A neighbourhood grocer in Milimani stocking loose grains, sealed pantry staples and seasonal produce. Shoppers can buy smaller portions for a single meal or stock up for the week.",
  "photo": "/home-vendor.webp",
  "approved": true,
  "owner": {
    "name": "Samuel Otieno",
    "role": "Owner of Corner Grocer",
    "introduction": "If you stop by Corner Grocer, I’m usually the one behind the counter. I weigh the rice and beans myself, and if you’re cooking for one or two, I’m happy to pack a smaller portion.",
    "portrait": {
      "url": "/home-vendor.webp",
      "position": "right",
      "zoom": 2.8
    }
  },
  "visit": {
    "publicAddress": "Milimani, Nakuru",
    "hours": "Mon–Sat, 8:00 am–6:00 pm",
    "pickup": "Available at the shop counter"
  }
}
```

[Certain] Owner, portrait, visit information, photo and approved are optional. Missing approval does not imply rejection. Do not invent owner identities/hours for stores without them. The Corner Grocer portrait reuses the vendor hero image; it is not proof of a real merchant identity.

## 6. Services and service providers

Sources: [`services.fixture.json`](../src/features/shopper/services.fixture.json) and [`services.ts`](../src/features/shopper/services.ts).

### Complete service inventory

| Service ID               | Service                      | Category / subcategory                             | Provider ID | Starting price / basis                  | Modes                |
| ------------------------ | ---------------------------- | -------------------------------------------------- | ----------- | --------------------------------------- | -------------------- |
| milimani-wash-fold       | Wash & fold laundry          | laundry-dry-cleaning / wash-fold                   | provider-1  | KSh 150 / per kg                        | drop-off, pickup     |
| cbd-phone-screen         | Phone screen repair          | electronics-repair / phone-repair                  | provider-5  | KSh 1,500 / labour                      | drop-off             |
| milimani-leak-repair     | Tap & leak repairs           | home-repairs-installation / plumbing               | provider-9  | KSh 600 / labour                        | home-visit           |
| milimani-routine-clean   | Routine home cleaning        | cleaning / house-cleaning                          | provider-13 | KSh 1,500 / per visit                   | home-visit           |
| cbd-everyday-laundry     | Everyday laundry care        | laundry-dry-cleaning / wash-fold                   | provider-2  | KSh 120 / per kg                        | drop-off             |
| milimani-phone-battery   | Phone battery replacement    | electronics-repair / phone-repair                  | provider-6  | KSh 800 / labour                        | drop-off             |
| cbd-drain-maintenance    | Drain & pipe maintenance     | home-repairs-installation / plumbing               | provider-10 | KSh 1,000 / labour                      | home-visit           |
| cbd-deep-clean           | One-off deep cleaning        | cleaning / house-cleaning                          | provider-14 | KSh 3,500 / per visit                   | home-visit           |
| milimani-suit-care       | Suit & garment dry cleaning  | laundry-dry-cleaning / dry-cleaning                | provider-3  | KSh 500 / per suit                      | drop-off, pickup     |
| milimani-appliance-check | Home appliance diagnosis     | electronics-repair / appliance-repair              | provider-7  | KSh 700 / per assessment                | home-visit, drop-off |
| milimani-washer-install  | Washing machine installation | home-repairs-installation / appliance-installation | provider-11 | KSh 1,200 / per installation            | home-visit           |
| milimani-carpet-care     | Carpet & rug cleaning        | cleaning / carpet-cleaning                         | provider-15 | KSh 300 / per square metre              | home-visit, pickup   |
| cbd-delicate-cleaning    | Delicate garment care        | laundry-dry-cleaning / dry-cleaning                | provider-4  | Quote required / quote after assessment | drop-off             |
| cbd-appliance-repair     | Appliance repair assessment  | electronics-repair / appliance-repair              | provider-8  | Quote required / quote after assessment | home-visit, drop-off |
| cbd-appliance-setup      | Household appliance setup    | home-repairs-installation / appliance-installation | provider-12 | Quote required / quote after assessment | home-visit           |
| cbd-rug-cleaning         | Drop-off rug cleaning        | cleaning / carpet-cleaning                         | provider-16 | KSh 250 / per square metre              | drop-off, pickup     |

### Complete provider registry, derived from service records

| Provider ID | Business                   | Person / owner  | Locality   | Service IDs              |
| ----------- | -------------------------- | --------------- | ---------- | ------------------------ |
| provider-1  | Milimani Laundry           | Jane Atieno     | Milimani   | milimani-wash-fold       |
| provider-5  | Tech Corner Repairs        | Kevin Ochieng   | Nakuru CBD | cbd-phone-screen         |
| provider-9  | Milimani Plumbing          | Samuel Odhiambo | Milimani   | milimani-leak-repair     |
| provider-13 | Milimani Home Care         | Faith Adhiambo  | Milimani   | milimani-routine-clean   |
| provider-2  | Fresh Start Laundry        | Brian Otieno    | Nakuru CBD | cbd-everyday-laundry     |
| provider-6  | Milimani Mobile Care       | Esther Njeri    | Milimani   | milimani-phone-battery   |
| provider-10 | Community Plumbing Works   | Rose Anyango    | Nakuru CBD | cbd-drain-maintenance    |
| provider-14 | Fresh Space Cleaners       | Daniel Kiptoo   | Nakuru CBD | cbd-deep-clean           |
| provider-3  | Neighbourhood Garment Care | Mercy Akinyi    | Milimani   | milimani-suit-care       |
| provider-7  | Home Appliance Care        | David Onyango   | Milimani   | milimani-appliance-check |
| provider-11 | Ready Home Installations   | Paul Mwangi     | Milimani   | milimani-washer-install  |
| provider-15 | Neighbourhood Carpet Care  | Mary Wambui     | Milimani   | milimani-carpet-care     |
| provider-4  | Town Cleaners              | Peter Kamau     | Nakuru CBD | cbd-delicate-cleaning    |
| provider-8  | Neighbourhood Fixers       | Grace Wanjiku   | Nakuru CBD | cbd-appliance-repair     |
| provider-12 | Local Installation Team    | Lilian Auma     | Nakuru CBD | cbd-appliance-setup      |
| provider-16 | Town Rug Wash              | John Omondi     | Nakuru CBD | cbd-rug-cleaning         |

[Certain] Service providers perform laundry, repair or cleaning work. Taskers are errand/pickup helpers. The current provider object has no portrait, phone, verification or live-availability field.

### Complete service structure example

```json
{
  "id": "milimani-wash-fold",
  "name": "Wash & fold laundry",
  "category": "laundry-dry-cleaning",
  "subcategory": "wash-fold",
  "provider": {
    "id": "provider-1",
    "businessName": "Milimani Laundry",
    "ownerName": "Jane Atieno",
    "locality": "Milimani"
  },
  "startingPrice": 150,
  "priceBasis": "per kg",
  "modes": ["drop-off", "pickup"],
  "rating": {
    "score": 4.8,
    "count": 24
  },
  "addedAt": "2026-12-01",
  "included": ["Washing and drying", "Folding everyday clothes"],
  "description": "Everyday laundry washed, dried and neatly folded. Separate delicate garments before drop-off."
}
```

| Field                  | Meaning                                                   |
| ---------------------- | --------------------------------------------------------- |
| id / name              | Stable service identity and title.                        |
| category / subcategory | Service navigation slugs.                                 |
| provider               | Embedded id, businessName, ownerName and locality.        |
| startingPrice          | Number or null; indication only, not an accepted quote.   |
| priceBasis             | Human-readable basis such as per kg, labour or per visit. |
| modes                  | home-visit, drop-off and/or pickup.                       |
| rating / addedAt       | Sample reputation summary and preview sorting date.       |
| included / description | Listed scope items and detail copy.                       |

[Certain] Service illustrations derive from category, not a provider photo. Favorites and quote previews use these sample records; live submission, messaging and booking confirmation remain integration work.

## 7. Tasker profiles and errands

Sources: [`taskers.ts`](../src/features/shopper/taskers.ts) and [`errands.ts`](../src/features/shopper/errands.ts).

| Tasker ID    | Name          | Locality   | Errand type IDs       | Introduction                                                 |
| ------------ | ------------- | ---------- | --------------------- | ------------------------------------------------------------ |
| sample-david | David Ouma    | Milimani   | shopping, parcel      | Help collecting your shopping and bringing parcels home.     |
| sample-grace | Grace Njeri   | Section 58 | documents, collection | A hand with document drop-offs and local collections.        |
| sample-peter | Peter Onyango | Lanet      | laundry, parcel       | Support with getting ready laundry and parcels back home.    |
| sample-joy   | Joy Wambui    | Milimani   | shopping, collection  | An extra hand for everyday shopping and agreed pickups.      |
| sample-amina | Amina Otieno  | Milimani   | shopping, collection  | A helping hand with your shopping list and everyday pickups. |
| sample-brian | Brian Mwangi  | Section 58 | parcel, documents     | Help getting parcels and documents to their next stop.       |
| sample-faith | Faith Achieng | Milimani   | laundry, shopping     | Support with laundry collections and trips to local shops.   |
| sample-kevin | Kevin Kamau   | Lanet      | collection, parcel    | An extra hand for collections and local parcel drop-offs.    |

Current TaskerProfile example:

```json
{
  "id": "sample-david",
  "name": "David Ouma",
  "locality": "Milimani",
  "introduction": "Help collecting your shopping and bringing parcels home.",
  "errandTypes": ["shopping", "parcel"]
}
```

[Certain] Optional photoUrl is supported, but none of these eight records supplies one; cards use initials. No tasker price/rating/availability/verification/contact fields exist in this fixture. Explore errands selects a type, not the displayed person.

### Complete errand type inventory

| ID         | Label                         | Pickup required | Description                                                                  |
| ---------- | ----------------------------- | --------------- | ---------------------------------------------------------------------------- |
| shopping   | Shopping from a list          | No              | Let someone pick up groceries, water or everyday supplies from nearby shops. |
| parcel     | Parcel pickup & drop-off      | Yes             | Get help collecting a parcel and taking it to an agreed local destination.   |
| laundry    | Laundry drop-off & collection | Yes             | Have laundry taken to your chosen cleaner, or collect it when it is ready.   |
| documents  | Document delivery             | Yes             | Arrange a local handover of documents between two agreed locations.          |
| collection | Local collections             | Yes             | Collect an item you have already arranged with a shop or another person.     |
| other      | Another local errand          | No              | Describe a different everyday task and explain where you need help.          |

Illustrative ErrandRequest, using current fields; not submitted:

```json
{
  "type": "shopping",
  "description": "Collect two 1 L water bottles from the agreed shop and bring them to my entrance.",
  "pickup": "",
  "destination": "Example entrance, Milimani, Nakuru",
  "timing": "flexible",
  "date": "",
  "timeWindow": "",
  "budget": "150",
  "contactName": "Demo Shopper",
  "phone": "+254700000000"
}
```

[Certain] Budget is a string. Timing is flexible/scheduled, with shared booking time windows. General errands remain a request preview. Existing rider self-acceptance concerns product-delivery orders, not these general errand requests.

## 8. Development API snapshot

[Certain] Historical read-only capture from the local public API: `2026-12-05T17:14:45.184Z`. This section is dated 5 December 2026 and may differ from today’s database. Only public TEST products are shown; no private cart/customer data was exported. Numeric IDs are environment-specific.

| API ID | Frontend ID | Product                | Store / locality                          | Price / unit         | Stock |
| ------ | ----------- | ---------------------- | ----------------------------------------- | -------------------- | ----- |
| 1      | live-1      | TEST Nearby rice       | TEST Chiro Discovery near shop / Milimani | KSh 180 / kg         | 20    |
| 2      | live-2      | TEST Nearby water      | TEST Chiro Discovery near shop / Milimani | KSh 60 / 1 L bottle  | 12    |
| 3      | live-3      | TEST Out of stock rice | TEST Chiro Discovery near shop / Milimani | KSh 170 / kg         | 0     |
| 4      | live-4      | TEST Farther rice      | TEST Chiro Discovery far shop / Lanet     | KSh 150 / kg         | 20    |
| 5      | live-5      | TEST Farther water     | TEST Chiro Discovery far shop / Lanet     | KSh 50 / 1 L bottle  | 12    |
| 6      | live-6      | TEST Cart rice 500 g   | TEST Chiro Discovery near shop / Milimani | KSh 150 / 500 g      | 20    |
| 7      | live-7      | TEST Cart water 1 L    | TEST Chiro Discovery near shop / Milimani | KSh 60 / 1 L bottle  | 12    |
| 8      | live-8      | TEST Cart water 2 L    | TEST Chiro Discovery near shop / Milimani | KSh 100 / 2 L bottle | 8     |

An actual public product response item from that capture:

```json
{
  "id": 6,
  "name": "TEST Cart rice 500 g",
  "description": "Development cart integration fixture; not a real offer.",
  "price": "150",
  "unit": "500 g",
  "stock": 20,
  "imageUrl": "/groceries-preview.webp",
  "category": {
    "id": 1,
    "name": "Groceries & Produce"
  },
  "vendor": {
    "id": 1,
    "businessName": "TEST Chiro Discovery near shop",
    "location": {
      "id": 3,
      "name": "Milimani"
    }
  },
  "distanceKm": null,
  "nearby": null
}
```

[Certain] GET /products returns items/page/limit/total. GET /products/:id is also available in the updated backend. The local live-detail adapter now reads that endpoint directly, optionally with locationId, without scanning the catalogue. Distance/nearby are null without a mapped location. Passing locationId enables nearby measurement. Zero-stock records can appear in the API response; the shopper listing filters them out. Public results exclude hidden products, unapproved vendors and suspended owners. The frontend adapter adds apiCategoryId/categoryName/nearby and resolves its own category slug.

The creation DTO accepts name, optional description, categoryId, price, optional unit/stock/imageUrl. Vendor identity comes from authentication. Create-product imageUrl validation requires HTTP(S); relative paths in TEST database rows are local fixture placeholders, not examples of valid product-create requests.

## 9. Location data

| ID  | Level         | Path                              | Latitude     | Longitude    |
| --- | ------------- | --------------------------------- | ------------ | ------------ |
| 6   | COUNTY        | Kisumu                            | Not supplied | Not supplied |
| 7   | TOWN          | Kisumu / Kisumu City              | Not supplied | Not supplied |
| 10  | NEIGHBOURHOOD | Kisumu / Kisumu City / Mamboleo   | -0.06        | 34.776       |
| 8   | NEIGHBOURHOOD | Kisumu / Kisumu City / Milimani   | -0.108       | 34.752       |
| 9   | NEIGHBOURHOOD | Kisumu / Kisumu City / Nyalenda   | -0.113       | 34.766       |
| 11  | COUNTY        | Nairobi                           | Not supplied | Not supplied |
| 12  | TOWN          | Nairobi / Westlands               | Not supplied | Not supplied |
| 14  | NEIGHBOURHOOD | Nairobi / Westlands / Kangemi     | -1.27        | 36.749       |
| 13  | NEIGHBOURHOOD | Nairobi / Westlands / Parklands   | -1.263       | 36.816       |
| 1   | COUNTY        | Nakuru                            | Not supplied | Not supplied |
| 2   | TOWN          | Nakuru / Nakuru Town              | Not supplied | Not supplied |
| 5   | NEIGHBOURHOOD | Nakuru / Nakuru Town / Lanet      | -0.298       | 36.14        |
| 3   | NEIGHBOURHOOD | Nakuru / Nakuru Town / Milimani   | -0.283       | 36.07        |
| 4   | NEIGHBOURHOOD | Nakuru / Nakuru Town / Section 58 | -0.292       | 36.092       |

Example BrowsingArea selection using IDs in the historical development database:

```json
{
  "id": 3,
  "name": "Milimani",
  "countyId": 1,
  "townId": 2,
  "path": ["Nakuru", "Nakuru Town", "Milimani"],
  "latitude": -0.283,
  "longitude": 36.07
}
```

[Certain] GET /locations returns counties; parentId selects children. GPS suggests a mapped neighbourhood in the chosen town and needs confirmation/correction. The confirmed public area is saved, not exact device coordinates. Browsing area and delivery address are separate.

## 10. Reviews and media

### Written review inventory

| Product ID              | Written entries |
| ----------------------- | --------------- |
| packed-rice             | 6               |
| countertop-blender      | 5               |
| loose-rice              | 6               |
| bottled-water-multipack | 4               |
| seasonal-fruit-basket   | 3               |

```json
{
  "id": "blender-1",
  "reviewer": "Amina N.",
  "date": "2026-12-01",
  "stars": 5,
  "body": "The speed dial is easy to reach, and the large jar fits a batch of smoothies for my family.",
  "photo": {
    "image": {
      "url": "/sample-inventory/blender-controls.webp"
    },
    "label": "Close-up of the blender controls"
  }
}
```

Review fields: id, reviewer, date, stars (1–5), optional size/body/photo. A text-free rating is intentional. Photo is an image object plus label. The complete 24 entries are in the appendix; these are not verified customer reviews.

### Reused primary product/store images

| Asset                     | Primary references |
| ------------------------- | ------------------ |
| /category-blender.webp    | 1                  |
| /featured-essentials.webp | 22                 |
| /groceries-preview.webp   | 12                 |
| /home-vendor.webp         | 1                  |

The blender demonstrates six local fixture entries: five images and one video. Live product details now also receive an ordered `media` array from `GET /products/:id`, backed by up to six owned `ProductMedia` attachments. The local blender files remain examples and were not uploaded.

```json
[
  {
    "kind": "image",
    "image": {
      "url": "/category-blender.webp",
      "fit": "contain"
    },
    "label": "Countertop blender and both jars"
  },
  {
    "kind": "image",
    "image": {
      "url": "/sample-inventory/blender-jar.webp",
      "fit": "contain"
    },
    "label": "Blending jar and lid"
  },
  {
    "kind": "image",
    "image": {
      "url": "/sample-inventory/blender-controls.webp",
      "fit": "contain"
    },
    "label": "Speed dial and control buttons"
  },
  {
    "kind": "image",
    "image": {
      "url": "/sample-inventory/blender-accessory.webp",
      "fit": "contain"
    },
    "label": "Second blending jar"
  },
  {
    "kind": "image",
    "image": {
      "url": "/sample-inventory/blender-base.webp",
      "fit": "contain"
    },
    "label": "Blender motor base"
  },
  {
    "kind": "video",
    "url": "/sample-inventory/blender-preview.mp4",
    "poster": "/category-blender.webp",
    "label": "Silent countertop blender preview"
  }
]
```

Fixture image data supports url, optional spritePosition and fit=contain. Fixture video data supports kind, url, optional poster/label and optional captions { url, language, label }. Store portraits additionally support position/zoom. The live API now stores owner/purpose-scoped Cloudinary assets, ordered product gallery attachments, and a vendor store photo. The live product detail adapter maps those media records to the same gallery component; it does not invent fixture labels, posters or captions. The local assets remain previews.

### Promotion fields

| Product ID              | Previous price | New         | Best seller |
| ----------------------- | -------------- | ----------- | ----------- |
| seasonal-fruit-basket   | KSh 400        | Not flagged | Yes         |
| fresh-vegetable-bundle  | KSh 220        | Yes         | Not flagged |
| pantry-staples-pack     | KSh 650        | Not flagged | Yes         |
| mixed-produce-box       | KSh 520        | Not flagged | Not flagged |
| countertop-blender      | KSh 5,400      | Yes         | Not flagged |
| packed-rice             | KSh 180        | Not flagged | Not flagged |
| bottled-water-multipack | KSh 280        | Not flagged | Not flagged |

[Certain] These promotion/rating fields belong to preview fixtures; the inspected public catalogue API does not supply them.

## 11. Service requests and quotes

### BookingDraft example: saved request, not confirmed booking

```json
{
  "serviceId": "milimani-wash-fold",
  "mode": "pickup",
  "preferredDate": "2026-12-12",
  "timeWindow": "morning",
  "description": "One large laundry basket and one duvet. Please assess the scope and send a quote.",
  "contactName": "Demo Shopper",
  "phone": "+254700000000",
  "addressId": "example-home",
  "address": "Example entrance, Milimani, Nakuru",
  "instructions": "Call at the entrance."
}
```

The browser envelope is { draft: BookingDraft, savedAt: ISO timestamp | null }, scoped by guest/account and service. Photo previews hold id/name/url/file:File in memory. A File or blob URL is not a JSON upload record; text drafts do not retain photos after reopening. Home visits/pickup need an address; drop-off does not need the customer’s home address.

| Window ID | Hours (EAT) |
| --------- | ----------- |
| morning   | 8 am–12 pm  |
| afternoon | 12–4 pm     |
| evening   | 4–6 pm      |

### Conversation preview structure

```json
{
  "id": 1,
  "author": "You",
  "body": "The basket is larger than usual. Please include pickup and return in the quote."
}
```

Current ThreadMessage has only id, author (You or Preview activity) and body. It has no persisted sender/request ID, timestamp, read status or attachment record. The quote preview tracks pending/accepted/changes/declined in component state. Acceptance reaches payment-pending preview, not a confirmed appointment.

### ServiceQuote example

```json
{
  "version": 1,
  "scope": "One large laundry basket, washing, drying and folding, plus one duvet. Example scope only.",
  "items": [
    {
      "label": "One large laundry basket",
      "amount": 1000
    },
    {
      "label": "One duvet",
      "amount": 400
    },
    {
      "label": "Pickup and return",
      "amount": 200
    }
  ],
  "date": "2026-12-12",
  "timeWindow": "morning",
  "expiresAt": "2026-12-11T12:00:00Z",
  "turnaround": "Return within 48 hours of collection or drop-off.",
  "exclusions": "Extra items, materials or work require a revised quote and your acceptance before payment."
}
```

This illustrative pickup quote totals KSh 1,600. Total is derived from items; ServiceQuote does not store a total/currency property. The sample generator sets expiry 24 hours after generation and uses request timing. Dates above are examples, not reserved availability. Final payable quotes, messaging, acceptance and payment require server contracts.

## 12. Accounts and supporting collections

### Profile display example

```json
{
  "id": 9001,
  "name": "Demo Shopper",
  "email": "shopper@example.invalid",
  "role": "CONSUMER",
  "phone": "+254700000000",
  "photoUrl": null,
  "location": {
    "id": 3,
    "path": ["Nakuru", "Nakuru Town", "Milimani"]
  }
}
```

Schema-based illustration, not an exported user. Authentication display fields are id/name/email/role; profile adds optional/null photoUrl, phone and location. Account photo is optional. Role values include CONSUMER/VENDOR/RIDER/ADMIN. Secrets are intentionally omitted.

### DeliveryAddress example

```json
{
  "id": "example-home",
  "label": "Home",
  "recipient": "Demo Shopper",
  "phone": "+254700000000",
  "address": "Example entrance, Milimani, Nakuru",
  "instructions": "Call at the entrance.",
  "isDefault": true
}
```

These are the current field names. Address data is browser-backed and scoped to guest/account, with additional/default addresses supported. This is not a server address record or a real residence.

| Collection       | Current data                                    | Boundary                                                                      |
| ---------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| Product wishlist | Product ID array such as packed-rice and live-6 | Browser-local guest/account scope; live snapshots are not stock authority.    |
| Service wishlist | Service ID array such as milimani-wash-fold     | Separate service namespace; navigation combines counts.                       |
| Recently viewed  | Ordered unique product IDs, up to 12            | Browser-local; four-item previews. Live details record views.                 |
| Cart count       | Sum of saved line quantities                    | Not the number of distinct product lines. Two 500 g units count as two items. |

### VendorApplication example

```json
{
  "id": 7001,
  "businessName": "Example Community Shop",
  "description": "Illustrative neighbourhood business application.",
  "phone": "+254700000000",
  "locationId": 3,
  "latitude": -0.283,
  "longitude": 36.07,
  "status": "PENDING",
  "reviewNote": null
}
```

Schema-based illustration, not a submission. Status is PENDING/APPROVED/REJECTED. Form coordinates/locationId are strings until validated into the payload. Private vendor applications must not be exposed as public store profiles.

## 13. Cart, checkout and delivery

### Backend cart response example

```json
{
  "vendors": [
    {
      "vendorId": 1,
      "vendorName": "TEST Chiro Discovery near shop",
      "items": [
        {
          "id": 901,
          "productId": 6,
          "name": "TEST Cart rice 500 g",
          "unitPrice": "150.00",
          "quantity": 2,
          "stock": 20,
          "lineTotal": "300.00",
          "unit": "500 g",
          "imageUrl": "/groceries-preview.webp"
        }
      ],
      "subtotal": "300.00"
    }
  ],
  "total": "300.00"
}
```

Schema-based example, not a customer-cart export. Existing endpoints are GET /cart, POST /cart/items, PATCH /cart/items/:id and DELETE /cart/items/:id. POST adds a delta; PATCH sets an absolute quantity. DELETE uses the cart-line ID. Authentication determines the buyer.

```json
{
  "productId": 6,
  "quantity": 2
}
```

The updated backend response includes unit and imageUrl. The local LiveCartLine adapter reads those cart fields directly and contains id/productId/vendorId/vendorName/name/quantity/stock/unitPrice/lineTotal, required unit, optional safe image and a stock-based unavailable flag. Vendor labels come from the enclosing group. It no longer scans the public catalogue. The cart response does not expose public visibility/approval flags, so unpublished-product visibility is not inferred from stock. Server prices/totals remain authoritative. The demo cart { productId:string, sizeId:string|null, quantity } is a different structure and is not automatically transferred or sent to the API.

### Checkout and per-vendor order example

```json
{
  "id": 1001,
  "userId": 9001,
  "deliveryAddress": "Example entrance, Milimani, Nakuru",
  "deliveryPhone": "+254700000000",
  "total": "300.00",
  "createdAt": "2026-12-10T10:00:00Z",
  "orders": [
    {
      "id": 2001,
      "checkoutId": 1001,
      "vendorId": 1,
      "riderId": null,
      "status": "PENDING",
      "deliveredAt": null,
      "subtotal": "300.00",
      "vendor": {
        "id": 1,
        "businessName": "TEST Chiro Discovery near shop"
      },
      "rider": null,
      "items": [
        {
          "id": 3001,
          "orderId": 2001,
          "productId": 6,
          "productName": "TEST Cart rice 500 g",
          "unitPrice": "150.00",
          "quantity": 2,
          "unit": "500 g"
        }
      ]
    }
  ]
}
```

This is a schema-based example, not an exported customer order. POST /checkout accepts deliveryAddress/deliveryPhone, uses the buyer cart, takes stock transactionally and creates one vendor order per vendor. GET /checkout and GET /checkout/:id provide buyer history/details. These fields do not implement payment/delivery fees; do not infer paid or free delivery. Order items snapshot name/price/quantity and unit. The confirmed development database reports all ten migrations applied, including add_order_item_unit and the later product gallery/store photo migration. No database migration or seed was needed during the order adapter update. Existing historical rows retain the migration default item unless otherwise updated.

The live frontend now uses this checkout contract. CheckoutRecord validates numeric IDs, ownership, date, shop orders, purchased units and decimal prices/totals. It converts API decimal strings to numbers for display. /checkout reviews the authenticated API cart, and /checkout/:checkoutId reads the persisted confirmation. The request body contains only deliveryAddress and deliveryPhone; product IDs, prices, totals, statuses and user IDs are never submitted as checkout authority.

Public catalogue result caching is separate from these private records. chiro.public-catalogue.v1 contains query key, updatedAt and validated public product/category arrays, with 60-second product freshness, 30-minute category freshness and a 24-hour persisted-age limit. Query keys include location, search coverage and search text. It shares in-flight requests, displays stale results while refreshing and is invalidated for products after successful checkout. It contains no cart, receipt, address or authentication data. Cart and checkout revalidate current buying data against the API.

Successful checkout also registers its validated CheckoutRecord in an account-scoped in-memory order update collection (version plus up to 20 confirmed receipts). My orders merges these receipts while refreshing GET /checkout, preferring server rows with the same ID. Another tab receives only a userId/nonce notification and fetches its own authorized history; no receipt/address/token is shared in localStorage. Confirmation can show the already-saved receipt while a follow-up read is pending or fails. Successful receipt reads refresh the server cart rather than assuming it is still empty when an older order is viewed.

DeliveryInput is the local form structure: selectedId, label, recipient, phone, address, instructions, save and makeDefault. Saved addresses use the existing browser-scoped DeliveryAddress records. The request combines recipient, address and optional directions into deliveryAddress, validates the complete string against 200 characters, and sends the trimmed phone separately (maximum 20 characters). There is no backend address-book relation or separate recipient/instructions field in this DTO.

CheckoutAttempt is a browser recovery record, not an order: attemptId, status (pending/uncertain/confirmed), startedAt and optional checkoutId. It is persisted under chiro.checkout-attempt.v1.<userId> before POST. Unknown results require GET /checkout recovery before an explicitly acknowledged retry. A Web Lock prevents overlapping checkout submissions in supporting tabs. This does not replace backend idempotency across devices. The live test initially encountered a Prisma P2028 five-second transaction timeout with rollback; later two-shop orders succeeded. This backend reliability issue remains a release follow-up.

| Backend status | Shopper label    |
| -------------- | ---------------- |
| PENDING        | Preparing        |
| READY          | Ready for pickup |
| PICKED_UP      | On the way       |
| DELIVERED      | Delivered        |
| CANCELLED      | Cancelled        |

Delivery responses link vendor/pickup, checkout/drop-off, optional rider and order items. Admin assignment, vendor Ready, rider available-delivery listing/self-accept, pickup and delivery endpoints exist. GET /rider/deliveries/available and POST /rider/deliveries/:id/accept do not constitute a public tasker directory or general errand contract. A CANCELLED enum value alone does not establish a cancellation operation.

## 14. Component-to-data map

| Component / surface                         | Data                                                         | Current use                                                                      |
| ------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Utility strip / location dialog             | BrowsingArea and public locations                            | Shared support/area strip above the sticky logo header.                          |
| BrowseMenu / CategoryList / CategoryPreview | Category/subcategory records and optional image              | Selection and descriptions.                                                      |
| Search / catalogue filters                  | Query, category, price, sort and optional preview fields     | Live and preview capabilities differ.                                            |
| Hero / action cards / category banners      | Static text, routes, icons and assets                        | Not separate backend inventory entities.                                         |
| RecentFinds                                 | Recent IDs resolved to product summaries                     | Four-item previews; full-width below cart.                                       |
| FeaturedProducts / FeaturedCarousel         | API products, up to ten available records in each of three categories | Prefer grocery forest/household clay/water sage; shared looping slider. |
| HomeServiceSections / ServiceCard           | First ten sample services                                    | Forest slider and saved-service controls.                                        |
| HomeServiceSections / TaskerCard            | Eight sample tasker profiles                                 | Clay slider; links select an errand type, not a person.                          |
| ProductCard / live details                  | ProductSummary / LiveProduct                                 | Public API records, stock and live cart actions.                                 |
| ProductMediaGallery                         | Primary image or optional ProductMedia list                  | Gallery design demonstrated with six media entries.                              |
| Description / Reviews / Store profile tabs  | Description, review map and store profile                    | Sample content is not invented for live records.                                 |
| PublicStorePage / StoreIntroduction         | Store/owner and store-scoped products                        | Five preview stores.                                                             |
| Service details / booking / quote cards     | ServiceListing, BookingDraft, ThreadMessage and ServiceQuote | Saved drafts and structured quote preview.                                       |
| ErrandsPage / ErrandRequestForm             | ErrandType and ErrandRequest                                 | Six types and request/review preview.                                            |
| LiveCartPage / summary / quantity stepper   | API cart with direct unit/image and vendor group fields      | Buyer saved cart, server totals and stock limits.                                |
| CheckoutPage / DeliveryForm / CheckoutItems | API cart, DeliveryInput and browser-saved DeliveryAddress    | Review server items by shop; submit only address and phone.                      |
| CheckoutConfirmationPage / CheckoutRecovery | CheckoutRecord and account-scoped CheckoutAttempt            | Read persisted orders, link to vendor orders and recover uncertain submissions. |
| AccountOrders                               | GET /checkout or generated preview rows                      | Development preview generates ten order rows from the first ten sample products. |
| Account / wishlist / addresses              | Profile, ID collections and DeliveryAddress                  | Some collections remain browser-backed.                                          |
| Seller application form                     | VendorApplicationDraft / VendorApplication                   | Existing vendor API contract.                                                    |
| Footer / MarketplaceGuide / callouts        | Static content, links, icons and images                      | Community guidance, not purchasable records.                                     |
| Cart toast / navigation badge               | Mutation result and quantity sum                             | Success only after the API response; current buyer scope.                        |

Footer social placeholders are Instagram, Facebook, X, TikTok, YouTube and LinkedIn. Planned payment labels are M-Pesa, Airtel Money, Visa, Mastercard and Payment on delivery. These assets are not evidence of connected accounts or payment processing.

## 15. Handoff boundaries and maintenance

- Keep frontend demo, development TEST data and real vendor inventory distinguishable; do not combine the product populations as one stock list.
- Use the agreed live base-unit rule. Legacy purchase/maxPerOrder preview objects are not new backend requirements.
- Do not invent tasker/provider photos, verification, ratings, pricing or availability where no source field exists.
- Empty navigation categories are not product listings. Service starting prices are not payable quotes.
- Backend cart unit/image fields and historical selling-unit snapshots are implemented; the local adapters and confirmed development schema now match those contracts. Live service contracts, public tasker profiles/general errands, public stores and private service media remain integration boundaries.
- Update source fixtures first, then reconcile these counts, tables and the appendix. This document is a dated snapshot, not a new runtime source of truth.
- api/prisma/seed-demo.sh is a separate setup script. Its existence does not mean its records are loaded. Demo login credentials are intentionally excluded.

### Source index

| Source                                                                                                                                            | Responsibility                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| [`categories.fixture.json`](../src/features/browse/categories.fixture.json)                                                                       | Navigation taxonomy                |
| [`products.ts`](../src/features/shopper/products.ts) + [`featured-products.fixture.json`](../src/features/shopper/featured-products.fixture.json) | Demo product inventory             |
| [`stores.ts`](../src/features/shopper/stores.ts)                                                                                                  | Store and owner previews           |
| [`services.fixture.json`](../src/features/shopper/services.fixture.json) + [`services.ts`](../src/features/shopper/services.ts)                   | Service/provider data              |
| [`taskers.ts`](../src/features/shopper/taskers.ts) + [`errands.ts`](../src/features/shopper/errands.ts)                                           | Taskers and errands                |
| [`reviews.ts`](../src/features/shopper/reviews.ts) + [`purchase.ts`](../src/features/shopper/purchase.ts)                                         | Reviews and preview buying options |
| [`bookings.ts`](../src/features/shopper/bookings.ts) + [`service-quotes.ts`](../src/features/shopper/service-quotes.ts)                           | Draft and quote structures         |
| [`addresses.ts`](../src/features/shopper/addresses.ts) + [`vendor-application.ts`](../src/features/shopper/vendor-application.ts)                 | Addresses and seller applications  |
| [`live-products.ts`](../src/features/shopper/live-products.ts) + [`live-cart.ts`](../src/features/shopper/live-cart.ts)                           | Current live adapters              |
| [API schema](../../api/prisma/schema.prisma)                                                                                                      | Persistent entities                |

## Appendix. Complete frontend fixture inventory

[Certain] This JSON contains all current fixture records: exact descriptions, service inclusions, provider identities, tasker introductions, crop positions and review text. Product vendorId is resolved using the existing store name/locality mapping. It is a sharing snapshot, not an API write payload or database seed.

```json
{
  "products": [
    {
      "id": "seasonal-fruit-basket",
      "name": "Seasonal fruit basket",
      "description": "An assortment of seasonal fruit for snacking or sharing.",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 350,
      "previousPrice": 400,
      "unit": "basket",
      "inStock": true,
      "maxPerOrder": 6,
      "availableQuantity": 3,
      "rating": {
        "score": 4.7,
        "count": 3
      },
      "addedAt": "2026-12-01",
      "isBestSeller": true,
      "category": "groceries-produce",
      "subcategory": "fruits",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "fresh-vegetable-bundle",
      "name": "Fresh vegetable bundle",
      "description": "A bundle of fresh vegetables for everyday cooking.",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 180,
      "previousPrice": 220,
      "unit": "bundle",
      "inStock": true,
      "maxPerOrder": 4,
      "availableQuantity": 12,
      "rating": {
        "score": 4.6,
        "count": 8
      },
      "addedAt": "2026-12-03",
      "isNew": true,
      "category": "groceries-produce",
      "subcategory": "vegetables",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "pantry-staples-pack",
      "name": "Pantry staples pack",
      "description": "A pack of pantry staples for everyday meals.",
      "vendor": "Corner Grocer",
      "locality": "Milimani",
      "price": 580,
      "previousPrice": 650,
      "unit": "pack",
      "inStock": true,
      "rating": {
        "score": 4.8,
        "count": 6
      },
      "addedAt": "2026-11-29",
      "isBestSeller": true,
      "category": "groceries-produce",
      "subcategory": "pantry-staples",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "corner-grocer"
    },
    {
      "id": "mixed-produce-box",
      "name": "Mixed produce box",
      "description": "A mixed box of fresh produce.",
      "vendor": "Corner Grocer",
      "locality": "Milimani",
      "price": 460,
      "previousPrice": 520,
      "unit": "box",
      "inStock": false,
      "rating": {
        "score": 4.5,
        "count": 4
      },
      "addedAt": "2026-11-30",
      "category": "groceries-produce",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "corner-grocer"
    },
    {
      "id": "countertop-blender",
      "name": "Countertop blender",
      "description": "A countertop blender with a clear blending jar, a second jar and a dial for speed control. The gallery includes close-up photos and a short product preview.",
      "vendor": "Town Appliances",
      "locality": "Nakuru CBD",
      "price": 4800,
      "previousPrice": 5400,
      "unit": "item",
      "inStock": true,
      "availableQuantity": 7,
      "maxPerOrder": 2,
      "rating": {
        "score": 4.6,
        "count": 5
      },
      "addedAt": "2026-12-02",
      "isNew": true,
      "category": "electronics-appliances",
      "subcategory": "home-appliances",
      "image": {
        "url": "/category-blender.webp",
        "fit": "contain"
      },
      "media": [
        {
          "kind": "image",
          "image": {
            "url": "/category-blender.webp",
            "fit": "contain"
          },
          "label": "Countertop blender and both jars"
        },
        {
          "kind": "image",
          "image": {
            "url": "/sample-inventory/blender-jar.webp",
            "fit": "contain"
          },
          "label": "Blending jar and lid"
        },
        {
          "kind": "image",
          "image": {
            "url": "/sample-inventory/blender-controls.webp",
            "fit": "contain"
          },
          "label": "Speed dial and control buttons"
        },
        {
          "kind": "image",
          "image": {
            "url": "/sample-inventory/blender-accessory.webp",
            "fit": "contain"
          },
          "label": "Second blending jar"
        },
        {
          "kind": "image",
          "image": {
            "url": "/sample-inventory/blender-base.webp",
            "fit": "contain"
          },
          "label": "Blender motor base"
        },
        {
          "kind": "video",
          "url": "/sample-inventory/blender-preview.mp4",
          "poster": "/category-blender.webp",
          "label": "Silent countertop blender preview"
        }
      ],
      "vendorId": "town-appliances"
    },
    {
      "id": "loose-rice",
      "name": "Loose rice",
      "description": "Loose white rice from the bulk bin. Choose 500 g, 1 kg, 2 kg or 3 kg, then choose how many portions of that size to buy.",
      "vendor": "Corner Grocer",
      "locality": "Milimani",
      "price": 300,
      "unit": "kg",
      "inStock": true,
      "availableQuantity": 18000,
      "maxPerOrder": 10000,
      "rating": {
        "score": 4.7,
        "count": 6
      },
      "purchase": {
        "kind": "weight",
        "sizes": [500, 1000, 2000, 3000]
      },
      "category": "groceries-produce",
      "subcategory": "pantry-staples",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "corner-grocer"
    },
    {
      "id": "packed-rice",
      "name": "Packed rice",
      "description": "Rice sold in sealed bags. Choose your preferred bag size.",
      "vendor": "Corner Grocer",
      "locality": "Milimani",
      "price": 160,
      "previousPrice": 180,
      "unit": "500 g bag",
      "inStock": true,
      "rating": {
        "score": 4.8,
        "count": 6
      },
      "purchase": {
        "kind": "packs",
        "options": [
          {
            "id": "500g",
            "label": "500 g bag",
            "price": 160,
            "previousPrice": 180,
            "availableQuantity": 8,
            "maxPerOrder": 6
          },
          {
            "id": "1kg",
            "label": "1 kg bag",
            "price": 310,
            "previousPrice": 350,
            "availableQuantity": 4,
            "maxPerOrder": 6
          },
          {
            "id": "2kg",
            "label": "2 kg bag",
            "price": 600,
            "availableQuantity": 0
          }
        ]
      },
      "category": "groceries-produce",
      "subcategory": "pantry-staples",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "corner-grocer"
    },
    {
      "id": "drinking-water-by-the-litre",
      "name": "Drinking water by the litre",
      "description": "Drinking water sold as a refill. Choose the refill size for your container, from 500 mL to 3 L.",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 12,
      "unit": "L",
      "inStock": true,
      "availableQuantity": 12000,
      "maxPerOrder": 5000,
      "purchase": {
        "kind": "volume",
        "sizes": [500, 1000, 2000, 3000]
      },
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "bottled-water-multipack",
      "name": "Bottled water multipack",
      "description": "Sealed drinking water sold in packs. Choose a pack by bottle size and how many bottles it contains.",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 240,
      "previousPrice": 280,
      "unit": "6 × 500 mL",
      "inStock": true,
      "rating": {
        "score": 4.5,
        "count": 4
      },
      "purchase": {
        "kind": "packs",
        "options": [
          {
            "id": "6x500ml",
            "label": "6 × 500 mL",
            "price": 240,
            "previousPrice": 280,
            "availableQuantity": 8,
            "maxPerOrder": 5
          },
          {
            "id": "12x500ml",
            "label": "12 × 500 mL",
            "price": 450,
            "availableQuantity": 3,
            "maxPerOrder": 5
          },
          {
            "id": "6x1l",
            "label": "6 × 1 L",
            "price": 510,
            "availableQuantity": 0
          }
        ]
      },
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "ripe-bananas",
      "name": "Ripe bananas",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 95,
      "unit": "bunch",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "fruits",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "seasonal-mangoes",
      "name": "Seasonal mangoes",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 160,
      "unit": "kg",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "fruits",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "sukuma-wiki",
      "name": "Sukuma wiki",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 45,
      "unit": "bunch",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "vegetables",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "fresh-tomatoes",
      "name": "Fresh tomatoes",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 120,
      "unit": "kg",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "vegetables",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "dried-red-beans",
      "name": "Dried red beans",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 190,
      "unit": "kg",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "pantry-staples",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "maize-flour",
      "name": "Maize flour",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "price": 160,
      "unit": "2 kg bag",
      "inStock": true,
      "category": "groceries-produce",
      "subcategory": "pantry-staples",
      "image": {
        "url": "/groceries-preview.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "market-greens"
    },
    {
      "id": "dishwashing-liquid",
      "name": "Dishwashing liquid",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 180,
      "unit": "500 mL bottle",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "cleaning-supplies",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "laundry-detergent",
      "name": "Laundry detergent",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 320,
      "unit": "1 L bottle",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "cleaning-supplies",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "surface-cleaner",
      "name": "Multi-surface cleaner",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 295,
      "unit": "500 mL bottle",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "cleaning-supplies",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "cleaning-cloths",
      "name": "Microfibre cleaning cloths",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 180,
      "unit": "pack",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "cleaning-supplies",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "kitchen-sponges",
      "name": "Kitchen sponges",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 95,
      "unit": "pack",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "cleaning-supplies",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "toilet-tissue",
      "name": "Toilet tissue",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 290,
      "unit": "4-roll pack",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "paper-goods",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "kitchen-paper",
      "name": "Kitchen paper rolls",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 255,
      "unit": "2-roll pack",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "paper-goods",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "facial-tissues",
      "name": "Facial tissues",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 145,
      "unit": "box",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "paper-goods",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "table-napkins",
      "name": "Table napkins",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 135,
      "unit": "pack",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "paper-goods",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "household-paper-pack",
      "name": "Household paper pack",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "price": 540,
      "unit": "bundle",
      "inStock": true,
      "category": "household-essentials",
      "subcategory": "paper-goods",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 100%"
      },
      "vendorId": "home-basics"
    },
    {
      "id": "drinking-water-refill",
      "name": "Drinking water refill",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 120,
      "unit": "20 L refill",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "mineral-water-500ml",
      "name": "Mineral water",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 40,
      "unit": "500 mL bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "bottled-water-1l",
      "name": "Bottled water",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 65,
      "unit": "1 L bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "family-drinking-water",
      "name": "Family drinking water",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 230,
      "unit": "5 L bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "bottled-water-pack",
      "name": "Bottled water pack",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 220,
      "unit": "6-bottle pack",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "drinking-water",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "0% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "orange-juice",
      "name": "Orange juice",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 150,
      "unit": "300 mL bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "juices-soft-drinks",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "mango-juice",
      "name": "Mango juice",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 170,
      "unit": "300 mL bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "juices-soft-drinks",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "passion-fruit-juice",
      "name": "Passion fruit juice",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 180,
      "unit": "300 mL bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "juices-soft-drinks",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "tropical-juice-blend",
      "name": "Tropical juice blend",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 210,
      "unit": "500 mL bottle",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "juices-soft-drinks",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    },
    {
      "id": "juice-duo",
      "name": "Orange and mango juice duo",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "price": 330,
      "unit": "2-bottle pack",
      "inStock": true,
      "category": "water-drinks",
      "subcategory": "juices-soft-drinks",
      "image": {
        "url": "/featured-essentials.webp",
        "spritePosition": "100% 0%"
      },
      "vendorId": "neighbourhood-water-shop"
    }
  ],
  "stores": [
    {
      "id": "corner-grocer",
      "vendor": "Corner Grocer",
      "locality": "Milimani",
      "description": "A neighbourhood grocer in Milimani stocking loose grains, sealed pantry staples and seasonal produce. Shoppers can buy smaller portions for a single meal or stock up for the week.",
      "photo": "/home-vendor.webp",
      "approved": true,
      "owner": {
        "name": "Samuel Otieno",
        "role": "Owner of Corner Grocer",
        "introduction": "If you stop by Corner Grocer, I’m usually the one behind the counter. I weigh the rice and beans myself, and if you’re cooking for one or two, I’m happy to pack a smaller portion.",
        "portrait": {
          "url": "/home-vendor.webp",
          "position": "right",
          "zoom": 2.8
        }
      },
      "visit": {
        "publicAddress": "Milimani, Nakuru",
        "hours": "Mon–Sat, 8:00 am–6:00 pm",
        "pickup": "Available at the shop counter"
      }
    },
    {
      "id": "market-greens",
      "vendor": "Market Greens",
      "locality": "Nakuru CBD",
      "description": "A produce shop in Nakuru CBD offering seasonal fruit, bundles of fresh vegetables and pantry staples for everyday cooking.",
      "approved": true,
      "visit": {
        "publicAddress": "Nakuru CBD",
        "hours": "Mon–Sat, 7:00 am–5:00 pm",
        "pickup": "Available at the produce counter"
      }
    },
    {
      "id": "neighbourhood-water-shop",
      "vendor": "Neighbourhood Water Shop",
      "locality": "Nakuru CBD",
      "description": "A local water supplier offering drinking water refills and packs of sealed bottles for households and small gatherings.",
      "visit": {
        "pickup": "Refills available at the shop"
      }
    },
    {
      "id": "town-appliances",
      "vendor": "Town Appliances",
      "locality": "Nakuru CBD",
      "description": "A local appliance shop offering kitchen equipment for everyday use, including countertop blenders."
    },
    {
      "id": "home-basics",
      "vendor": "Home Basics",
      "locality": "Milimani",
      "description": "A sample neighbourhood shop for everyday household and personal-care essentials."
    }
  ],
  "services": [
    {
      "id": "milimani-wash-fold",
      "name": "Wash & fold laundry",
      "category": "laundry-dry-cleaning",
      "subcategory": "wash-fold",
      "provider": {
        "id": "provider-1",
        "businessName": "Milimani Laundry",
        "ownerName": "Jane Atieno",
        "locality": "Milimani"
      },
      "startingPrice": 150,
      "priceBasis": "per kg",
      "modes": ["drop-off", "pickup"],
      "rating": {
        "score": 4.8,
        "count": 24
      },
      "addedAt": "2026-12-01",
      "included": ["Washing and drying", "Folding everyday clothes"],
      "description": "Everyday laundry washed, dried and neatly folded. Separate delicate garments before drop-off."
    },
    {
      "id": "cbd-phone-screen",
      "name": "Phone screen repair",
      "category": "electronics-repair",
      "subcategory": "phone-repair",
      "provider": {
        "id": "provider-5",
        "businessName": "Tech Corner Repairs",
        "ownerName": "Kevin Ochieng",
        "locality": "Nakuru CBD"
      },
      "startingPrice": 1500,
      "priceBasis": "labour",
      "modes": ["drop-off"],
      "rating": {
        "score": 4.7,
        "count": 45
      },
      "addedAt": "2026-12-02",
      "included": ["Fault assessment", "Repair estimate"],
      "description": "Screen and display repairs. Parts and compatibility are assessed separately before work begins."
    },
    {
      "id": "milimani-leak-repair",
      "name": "Tap & leak repairs",
      "category": "home-repairs-installation",
      "subcategory": "plumbing",
      "provider": {
        "id": "provider-9",
        "businessName": "Milimani Plumbing",
        "ownerName": "Samuel Odhiambo",
        "locality": "Milimani"
      },
      "startingPrice": 600,
      "priceBasis": "labour",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.8,
        "count": 34
      },
      "addedAt": "2026-12-03",
      "included": ["Leak inspection", "Minor repair labour"],
      "description": "Help with leaking taps and accessible plumbing fixtures. Materials and larger repairs need a separate quote."
    },
    {
      "id": "milimani-routine-clean",
      "name": "Routine home cleaning",
      "category": "cleaning",
      "subcategory": "house-cleaning",
      "provider": {
        "id": "provider-13",
        "businessName": "Milimani Home Care",
        "ownerName": "Faith Adhiambo",
        "locality": "Milimani"
      },
      "startingPrice": 1500,
      "priceBasis": "per visit",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.8,
        "count": 38
      },
      "addedAt": "2026-12-04",
      "included": [
        "General dusting",
        "Floor cleaning",
        "Kitchen surface cleaning"
      ],
      "description": "A routine tidy and clean for lived-in spaces. The provider confirms the rooms and scope before a visit."
    },
    {
      "id": "cbd-everyday-laundry",
      "name": "Everyday laundry care",
      "category": "laundry-dry-cleaning",
      "subcategory": "wash-fold",
      "provider": {
        "id": "provider-2",
        "businessName": "Fresh Start Laundry",
        "ownerName": "Brian Otieno",
        "locality": "Nakuru CBD"
      },
      "startingPrice": 120,
      "priceBasis": "per kg",
      "modes": ["drop-off"],
      "rating": {
        "score": 4.5,
        "count": 18
      },
      "addedAt": "2026-11-28",
      "included": ["Washing and drying", "Standard folding"],
      "description": "A local drop-off option for everyday clothes and household laundry."
    },
    {
      "id": "milimani-phone-battery",
      "name": "Phone battery replacement",
      "category": "electronics-repair",
      "subcategory": "phone-repair",
      "provider": {
        "id": "provider-6",
        "businessName": "Milimani Mobile Care",
        "ownerName": "Esther Njeri",
        "locality": "Milimani"
      },
      "startingPrice": 800,
      "priceBasis": "labour",
      "modes": ["drop-off"],
      "rating": {
        "score": 4.4,
        "count": 12
      },
      "addedAt": "2026-11-29",
      "included": ["Battery assessment", "Replacement labour"],
      "description": "Help with phones that drain quickly or no longer hold a charge. Replacement parts are quoted separately."
    },
    {
      "id": "cbd-drain-maintenance",
      "name": "Drain & pipe maintenance",
      "category": "home-repairs-installation",
      "subcategory": "plumbing",
      "provider": {
        "id": "provider-10",
        "businessName": "Community Plumbing Works",
        "ownerName": "Rose Anyango",
        "locality": "Nakuru CBD"
      },
      "startingPrice": 1000,
      "priceBasis": "labour",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.6,
        "count": 22
      },
      "addedAt": "2026-11-27",
      "included": ["Inspection", "Basic clearing labour"],
      "description": "Local help for blocked sinks and household pipe maintenance. The provider confirms the scope before work."
    },
    {
      "id": "cbd-deep-clean",
      "name": "One-off deep cleaning",
      "category": "cleaning",
      "subcategory": "house-cleaning",
      "provider": {
        "id": "provider-14",
        "businessName": "Fresh Space Cleaners",
        "ownerName": "Daniel Kiptoo",
        "locality": "Nakuru CBD"
      },
      "startingPrice": 3500,
      "priceBasis": "per visit",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.7,
        "count": 26
      },
      "addedAt": "2026-12-01",
      "included": ["Room assessment", "Detailed cleaning plan"],
      "description": "A deeper clean for a home that needs extra attention. Size and condition affect the final quote."
    },
    {
      "id": "milimani-suit-care",
      "name": "Suit & garment dry cleaning",
      "category": "laundry-dry-cleaning",
      "subcategory": "dry-cleaning",
      "provider": {
        "id": "provider-3",
        "businessName": "Neighbourhood Garment Care",
        "ownerName": "Mercy Akinyi",
        "locality": "Milimani"
      },
      "startingPrice": 500,
      "priceBasis": "per suit",
      "modes": ["drop-off", "pickup"],
      "rating": {
        "score": 4.9,
        "count": 32
      },
      "addedAt": "2026-12-03",
      "included": ["Garment assessment", "Dry cleaning", "Pressing"],
      "description": "Care for suits and garments that need a different approach from everyday washing."
    },
    {
      "id": "milimani-appliance-check",
      "name": "Home appliance diagnosis",
      "category": "electronics-repair",
      "subcategory": "appliance-repair",
      "provider": {
        "id": "provider-7",
        "businessName": "Home Appliance Care",
        "ownerName": "David Onyango",
        "locality": "Milimani"
      },
      "startingPrice": 700,
      "priceBasis": "per assessment",
      "modes": ["home-visit", "drop-off"],
      "rating": {
        "score": 4.8,
        "count": 28
      },
      "addedAt": "2026-12-04",
      "included": ["Fault diagnosis", "Repair recommendation"],
      "description": "Find the cause of a problem with a blender, cooker or other household appliance before agreeing to repairs."
    },
    {
      "id": "milimani-washer-install",
      "name": "Washing machine installation",
      "category": "home-repairs-installation",
      "subcategory": "appliance-installation",
      "provider": {
        "id": "provider-11",
        "businessName": "Ready Home Installations",
        "ownerName": "Paul Mwangi",
        "locality": "Milimani"
      },
      "startingPrice": 1200,
      "priceBasis": "per installation",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.9,
        "count": 19
      },
      "addedAt": "2026-12-02",
      "included": [
        "Placement check",
        "Standard connection",
        "Basic function check"
      ],
      "description": "Set up a washing machine where suitable water, drainage and power connections are already available."
    },
    {
      "id": "milimani-carpet-care",
      "name": "Carpet & rug cleaning",
      "category": "cleaning",
      "subcategory": "carpet-cleaning",
      "provider": {
        "id": "provider-15",
        "businessName": "Neighbourhood Carpet Care",
        "ownerName": "Mary Wambui",
        "locality": "Milimani"
      },
      "startingPrice": 300,
      "priceBasis": "per square metre",
      "modes": ["home-visit", "pickup"],
      "rating": {
        "score": 4.6,
        "count": 21
      },
      "addedAt": "2026-11-29",
      "included": ["Fabric assessment", "Cleaning", "Drying guidance"],
      "description": "Refresh carpets and rugs with cleaning suited to their material. Confirm measurements and drying arrangements."
    },
    {
      "id": "cbd-delicate-cleaning",
      "name": "Delicate garment care",
      "category": "laundry-dry-cleaning",
      "subcategory": "dry-cleaning",
      "provider": {
        "id": "provider-4",
        "businessName": "Town Cleaners",
        "ownerName": "Peter Kamau",
        "locality": "Nakuru CBD"
      },
      "startingPrice": null,
      "priceBasis": "quote after assessment",
      "modes": ["drop-off"],
      "rating": {
        "score": 4.6,
        "count": 16
      },
      "addedAt": "2026-11-25",
      "included": ["Fabric assessment", "Recommended cleaning plan"],
      "description": "Discuss the fabric and garment condition with the provider before agreeing on a price."
    },
    {
      "id": "cbd-appliance-repair",
      "name": "Appliance repair assessment",
      "category": "electronics-repair",
      "subcategory": "appliance-repair",
      "provider": {
        "id": "provider-8",
        "businessName": "Neighbourhood Fixers",
        "ownerName": "Grace Wanjiku",
        "locality": "Nakuru CBD"
      },
      "startingPrice": null,
      "priceBasis": "quote after assessment",
      "modes": ["home-visit", "drop-off"],
      "rating": {
        "score": 4.3,
        "count": 10
      },
      "addedAt": "2026-11-26",
      "included": ["Appliance assessment", "Parts and labour estimate"],
      "description": "Discuss an appliance fault with a local technician. Final repair costs depend on the work and parts needed."
    },
    {
      "id": "cbd-appliance-setup",
      "name": "Household appliance setup",
      "category": "home-repairs-installation",
      "subcategory": "appliance-installation",
      "provider": {
        "id": "provider-12",
        "businessName": "Local Installation Team",
        "ownerName": "Lilian Auma",
        "locality": "Nakuru CBD"
      },
      "startingPrice": null,
      "priceBasis": "quote after assessment",
      "modes": ["home-visit"],
      "rating": {
        "score": 4.5,
        "count": 14
      },
      "addedAt": "2026-11-30",
      "included": ["Site assessment", "Installation estimate"],
      "description": "Discuss the appliance and its required connections with the provider before scheduling an installation."
    },
    {
      "id": "cbd-rug-cleaning",
      "name": "Drop-off rug cleaning",
      "category": "cleaning",
      "subcategory": "carpet-cleaning",
      "provider": {
        "id": "provider-16",
        "businessName": "Town Rug Wash",
        "ownerName": "John Omondi",
        "locality": "Nakuru CBD"
      },
      "startingPrice": 250,
      "priceBasis": "per square metre",
      "modes": ["drop-off", "pickup"],
      "rating": {
        "score": 4.4,
        "count": 11
      },
      "addedAt": "2026-12-02",
      "included": ["Rug assessment", "Washing", "Drying"],
      "description": "A drop-off option for household rugs. Pickup arrangements and costs are confirmed separately."
    }
  ],
  "taskers": [
    {
      "id": "sample-david",
      "name": "David Ouma",
      "locality": "Milimani",
      "introduction": "Help collecting your shopping and bringing parcels home.",
      "errandTypes": ["shopping", "parcel"]
    },
    {
      "id": "sample-grace",
      "name": "Grace Njeri",
      "locality": "Section 58",
      "introduction": "A hand with document drop-offs and local collections.",
      "errandTypes": ["documents", "collection"]
    },
    {
      "id": "sample-peter",
      "name": "Peter Onyango",
      "locality": "Lanet",
      "introduction": "Support with getting ready laundry and parcels back home.",
      "errandTypes": ["laundry", "parcel"]
    },
    {
      "id": "sample-joy",
      "name": "Joy Wambui",
      "locality": "Milimani",
      "introduction": "An extra hand for everyday shopping and agreed pickups.",
      "errandTypes": ["shopping", "collection"]
    },
    {
      "id": "sample-amina",
      "name": "Amina Otieno",
      "locality": "Milimani",
      "introduction": "A helping hand with your shopping list and everyday pickups.",
      "errandTypes": ["shopping", "collection"]
    },
    {
      "id": "sample-brian",
      "name": "Brian Mwangi",
      "locality": "Section 58",
      "introduction": "Help getting parcels and documents to their next stop.",
      "errandTypes": ["parcel", "documents"]
    },
    {
      "id": "sample-faith",
      "name": "Faith Achieng",
      "locality": "Milimani",
      "introduction": "Support with laundry collections and trips to local shops.",
      "errandTypes": ["laundry", "shopping"]
    },
    {
      "id": "sample-kevin",
      "name": "Kevin Kamau",
      "locality": "Lanet",
      "introduction": "An extra hand for collections and local parcel drop-offs.",
      "errandTypes": ["collection", "parcel"]
    }
  ],
  "errands": [
    {
      "id": "shopping",
      "title": "Shopping from a list",
      "description": "Let someone pick up groceries, water or everyday supplies from nearby shops.",
      "example": "Buy the items on my list from a shop in my neighbourhood and bring them to my home.",
      "pickupRequired": false
    },
    {
      "id": "parcel",
      "title": "Parcel pickup & drop-off",
      "description": "Get help collecting a parcel and taking it to an agreed local destination.",
      "example": "Collect a small parcel from the collection point and bring it to my address.",
      "pickupRequired": true
    },
    {
      "id": "laundry",
      "title": "Laundry drop-off & collection",
      "description": "Have laundry taken to your chosen cleaner, or collect it when it is ready.",
      "example": "Collect my ready laundry from the cleaner and deliver it to my home.",
      "pickupRequired": true
    },
    {
      "id": "documents",
      "title": "Document delivery",
      "description": "Arrange a local handover of documents between two agreed locations.",
      "example": "Collect an envelope from my office and deliver it to the named recipient.",
      "pickupRequired": true
    },
    {
      "id": "collection",
      "title": "Local collections",
      "description": "Collect an item you have already arranged with a shop or another person.",
      "example": "Pick up my prepaid order from the shop and bring it to my address.",
      "pickupRequired": true
    },
    {
      "id": "other",
      "title": "Another local errand",
      "description": "Describe a different everyday task and explain where you need help.",
      "example": "Describe the task, what needs to be handled and the location where you need help.",
      "pickupRequired": false
    }
  ],
  "reviews": {
    "packed-rice": [
      {
        "id": "rice-1",
        "reviewer": "Mercy W.",
        "date": "2026-11-30",
        "stars": 5,
        "size": "1 kg bag",
        "body": "The bag arrived sealed. The rice cooked evenly and was enough for several meals."
      },
      {
        "id": "rice-2",
        "reviewer": "Anonymous shopper",
        "date": "2026-12-02",
        "stars": 5,
        "size": "500 g bag"
      },
      {
        "id": "rice-3",
        "reviewer": "Brian O.",
        "date": "2026-11-28",
        "stars": 4,
        "size": "1 kg bag",
        "body": "Good for everyday cooking. The label could make the grain type clearer."
      },
      {
        "id": "rice-4",
        "reviewer": "Njeri K.",
        "date": "2026-12-01",
        "stars": 5,
        "size": "500 g bag",
        "body": "The smaller bag was just the right size for trying it out."
      },
      {
        "id": "rice-5",
        "reviewer": "Anonymous shopper",
        "date": "2026-11-26",
        "stars": 5,
        "size": "1 kg bag"
      },
      {
        "id": "rice-6",
        "reviewer": "Faith M.",
        "date": "2026-11-25",
        "stars": 5,
        "size": "500 g bag",
        "body": "Easy to store and enough for the two of us."
      }
    ],
    "countertop-blender": [
      {
        "id": "blender-1",
        "reviewer": "Amina N.",
        "date": "2026-12-01",
        "stars": 5,
        "body": "The speed dial is easy to reach, and the large jar fits a batch of smoothies for my family.",
        "photo": {
          "image": {
            "url": "/sample-inventory/blender-controls.webp"
          },
          "label": "Close-up of the blender controls"
        }
      },
      {
        "id": "blender-2",
        "reviewer": "Kevin M.",
        "date": "2026-12-03",
        "stars": 4,
        "body": "It blends frozen fruit well. The motor is a bit loud at the highest speed."
      },
      {
        "id": "blender-3",
        "reviewer": "Joy A.",
        "date": "2026-11-30",
        "stars": 5,
        "body": "I use the second jar for smaller batches. Both jars are easy to rinse.",
        "photo": {
          "image": {
            "url": "/sample-inventory/blender-accessory.webp"
          },
          "label": "The blender’s second jar"
        }
      },
      {
        "id": "blender-4",
        "reviewer": "Anonymous shopper",
        "date": "2026-12-02",
        "stars": 5
      },
      {
        "id": "blender-5",
        "reviewer": "Sam K.",
        "date": "2026-11-29",
        "stars": 4,
        "body": "The base sits firmly on the counter. I would have liked a longer power cord."
      }
    ],
    "loose-rice": [
      {
        "id": "loose-rice-1",
        "reviewer": "Esther M.",
        "date": "2026-12-01",
        "stars": 5,
        "size": "500 g",
        "body": "I tried the smallest portion first. It was enough for dinner and a little left over for lunch."
      },
      {
        "id": "loose-rice-2",
        "reviewer": "Daniel K.",
        "date": "2026-12-03",
        "stars": 4,
        "size": "2 kg",
        "body": "The rice cooked well with beans. I would have liked the weight written on the bag."
      },
      {
        "id": "loose-rice-3",
        "reviewer": "Salma A.",
        "date": "2026-11-29",
        "stars": 5,
        "size": "500 g",
        "body": "I ordered two portions and received them in separate bags, which made them easier to store."
      },
      {
        "id": "loose-rice-4",
        "reviewer": "Anonymous shopper",
        "date": "2026-11-30",
        "stars": 5,
        "size": "1 kg"
      },
      {
        "id": "loose-rice-5",
        "reviewer": "John O.",
        "date": "2026-11-26",
        "stars": 4,
        "size": "3 kg",
        "body": "Good for cooking in batches. I transferred it to a container when it arrived."
      },
      {
        "id": "loose-rice-6",
        "reviewer": "Wanjiku N.",
        "date": "2026-11-28",
        "stars": 5,
        "size": "1 kg",
        "body": "The grains stayed separate when I made pilau."
      }
    ],
    "bottled-water-multipack": [
      {
        "id": "water-pack-1",
        "reviewer": "Neema J.",
        "date": "2026-12-02",
        "stars": 5,
        "size": "12 × 500 mL",
        "body": "We bought a pack for a small meeting. All twelve bottles were there and the caps were sealed.",
        "photo": {
          "image": {
            "url": "/featured-essentials.webp",
            "spritePosition": "0% 0%"
          },
          "label": "Sample photo of sealed drinking water bottles"
        }
      },
      {
        "id": "water-pack-2",
        "reviewer": "Peter L.",
        "date": "2026-11-27",
        "stars": 4,
        "size": "6 × 500 mL",
        "body": "The bottles were fine. The outer wrapping was loose when the pack arrived."
      },
      {
        "id": "water-pack-3",
        "reviewer": "Anonymous shopper",
        "date": "2026-12-03",
        "stars": 5,
        "size": "6 × 1 L"
      },
      {
        "id": "water-pack-4",
        "reviewer": "Ruth A.",
        "date": "2026-12-01",
        "stars": 4,
        "size": "6 × 500 mL",
        "body": "The small bottles fit neatly in our lunch bags."
      }
    ],
    "seasonal-fruit-basket": [
      {
        "id": "fruit-basket-1",
        "reviewer": "Lydia B.",
        "date": "2026-12-01",
        "stars": 5,
        "body": "There was a good mix for the week. We ate the ripe mango first and saved the bananas for later.",
        "photo": {
          "image": {
            "url": "/groceries-preview.webp",
            "spritePosition": "100% 0%"
          },
          "label": "Sample photo of mangoes, bananas, avocado and passion fruit"
        }
      },
      {
        "id": "fruit-basket-2",
        "reviewer": "Chris M.",
        "date": "2026-12-03",
        "stars": 4,
        "body": "The fruit was in good condition. A few pieces needed another day to ripen."
      },
      {
        "id": "fruit-basket-3",
        "reviewer": "Anonymous shopper",
        "date": "2026-11-30",
        "stars": 5
      }
    ]
  },
  "categories": {
    "products": [
      {
        "label": "Groceries & Produce",
        "slug": "groceries-produce",
        "description": "Find fresh produce and everyday pantry essentials from shops in your area.",
        "image": {
          "url": "/groceries-preview.webp",
          "spritePosition": "0% 0%"
        },
        "subcategories": [
          {
            "label": "Fruits",
            "slug": "fruits",
            "description": "Browse bananas, mangoes, avocados and other seasonal fruit.",
            "image": {
              "url": "/groceries-preview.webp",
              "spritePosition": "100% 0%"
            }
          },
          {
            "label": "Vegetables",
            "slug": "vegetables",
            "description": "Find sukuma wiki, tomatoes, onions and other vegetables for everyday meals.",
            "image": {
              "url": "/groceries-preview.webp",
              "spritePosition": "0% 100%"
            }
          },
          {
            "label": "Pantry staples",
            "slug": "pantry-staples",
            "description": "Stock up on rice, beans, maize flour and other kitchen staples.",
            "image": {
              "url": "/groceries-preview.webp",
              "spritePosition": "100% 100%"
            }
          }
        ]
      },
      {
        "label": "Water & Drinks",
        "slug": "water-drinks",
        "subcategories": [
          {
            "label": "Drinking water",
            "slug": "drinking-water",
            "description": "Find bottled water and refill options from nearby suppliers."
          },
          {
            "label": "Juices & soft drinks",
            "slug": "juices-soft-drinks",
            "description": "Browse juices, sodas and other soft drinks."
          }
        ],
        "description": "Shop for drinking water, juices and other everyday drinks."
      },
      {
        "label": "Prepared Food & Bakery",
        "slug": "prepared-food-bakery",
        "subcategories": [
          {
            "label": "Ready meals",
            "slug": "ready-meals",
            "description": "Browse prepared dishes from nearby kitchens and food vendors."
          },
          {
            "label": "Bread & pastries",
            "slug": "bread-pastries",
            "description": "Shop for bread, rolls and pastries from local bakeries."
          }
        ],
        "description": "Find ready-to-eat meals and baked goods from local shops."
      },
      {
        "label": "Household Essentials",
        "slug": "household-essentials",
        "subcategories": [
          {
            "label": "Cleaning supplies",
            "slug": "cleaning-supplies",
            "description": "Find detergents, dish soap and other cleaning products."
          },
          {
            "label": "Paper goods",
            "slug": "paper-goods",
            "description": "Browse tissue, kitchen rolls and other household paper products."
          }
        ],
        "description": "Stock up on cleaning supplies and everyday household goods."
      },
      {
        "label": "Electronics & Appliances",
        "slug": "electronics-appliances",
        "subcategories": [
          {
            "label": "Home appliances",
            "slug": "home-appliances",
            "description": "Browse blenders, kettles and other household appliances."
          },
          {
            "label": "Electronic accessories",
            "slug": "electronic-accessories",
            "description": "Shop for cables, chargers and other device accessories."
          }
        ],
        "description": "Find home appliances and accessories from nearby shops."
      },
      {
        "label": "Home & Hardware",
        "slug": "home-hardware",
        "subcategories": [
          {
            "label": "Tools & supplies",
            "slug": "tools-supplies",
            "description": "Browse hand tools, fasteners and supplies for small repairs."
          },
          {
            "label": "Home & kitchen",
            "slug": "home-kitchen",
            "description": "Shop for cookware, utensils and other home essentials."
          }
        ],
        "description": "Find practical supplies for home maintenance and everyday use."
      },
      {
        "label": "Clothing & Personal Care",
        "slug": "clothing-personal-care",
        "subcategories": [
          {
            "label": "Clothing",
            "slug": "clothing",
            "description": "Find everyday clothes from shops in your area."
          },
          {
            "label": "Personal care",
            "slug": "personal-care",
            "description": "Shop for soap, toiletries and other personal care essentials."
          }
        ],
        "description": "Browse clothing and everyday personal care products."
      },
      {
        "label": "School & Office Supplies",
        "slug": "school-office-supplies",
        "subcategories": [
          {
            "label": "School supplies",
            "slug": "school-supplies",
            "description": "Browse exercise books, pens and other classroom essentials."
          },
          {
            "label": "Office stationery",
            "slug": "office-stationery",
            "description": "Shop for paper, folders and everyday office stationery."
          }
        ],
        "description": "Find supplies for classrooms, desks and home offices."
      }
    ],
    "services": [
      {
        "label": "Laundry & dry cleaning",
        "slug": "laundry-dry-cleaning",
        "description": "Find neighbourhood laundry shops for everyday clothes and garments that need special care.",
        "subcategories": [
          {
            "label": "Wash & fold",
            "slug": "wash-fold",
            "description": "Get everyday clothes washed, dried and folded."
          },
          {
            "label": "Dry cleaning",
            "slug": "dry-cleaning",
            "description": "Find care for suits, coats and other delicate garments."
          }
        ]
      },
      {
        "label": "Electronics repair",
        "slug": "electronics-repair",
        "description": "Find local technicians for phones and household appliances.",
        "subcategories": [
          {
            "label": "Phone repair",
            "slug": "phone-repair",
            "description": "Get help with screen damage, battery problems and other phone faults."
          },
          {
            "label": "Appliance repair",
            "slug": "appliance-repair",
            "description": "Find a technician to check or repair a household appliance."
          }
        ]
      },
      {
        "label": "Home repairs & installation",
        "slug": "home-repairs-installation",
        "description": "Find local help for home maintenance and installation.",
        "subcategories": [
          {
            "label": "Plumbing",
            "slug": "plumbing",
            "description": "Get help with leaks, blocked drains and plumbing fixtures."
          },
          {
            "label": "Appliance installation",
            "slug": "appliance-installation",
            "description": "Find help setting up a new household appliance."
          }
        ]
      },
      {
        "label": "Cleaning",
        "slug": "cleaning",
        "description": "Find local cleaners for your home and soft furnishings.",
        "subcategories": [
          {
            "label": "House cleaning",
            "slug": "house-cleaning",
            "description": "Browse providers for routine or one-off home cleaning."
          },
          {
            "label": "Carpet cleaning",
            "slug": "carpet-cleaning",
            "description": "Find local help for cleaning rugs and carpets."
          }
        ]
      }
    ]
  }
}
```
