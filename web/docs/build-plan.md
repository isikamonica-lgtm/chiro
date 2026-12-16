# Chiro frontend build plan

**Submission deadline** · Saturday, 5 December 2026 at 11:59 p.m. EAT

The release flow starts with vendor approval, continues through nearby discovery and a two-vendor checkout, and ends with a buyer seeing delivery progress for each vendor. Build in one React app under `web/`. Use the supplied homepage PDF as the visual reference and the [frontend style guide](../style-guide.md) for implementation. Record decisions, reproducible errors, fixes, and open questions in the [build log](build-log.md).

## Frontend A · Verified build queue

**Current priority, reviewed on 10 December 2026:** live shopper cart and checkout are connected locally to the existing authenticated API. Vin's smallest-selling-unit and stock rules remain in effect. Checkout collects delivery details, reviews the server cart, submits POST /checkout and opens a saved GET /checkout/:id confirmation with links to the per-shop orders. Guest demo items stay separate. The development database has all ten migrations applied, including product galleries and store photos. Checkout places orders only: the API does not collect payment or calculate delivery charges. Before treating the flow as release-ready, resolve the observed backend transaction timeout and verify delivery progress with the team.

**Immediate next steps**

**Catalogue caching checkpoint:** Homepage featured products and Shop now share public results keyed by area/scope/search, with 60-second product freshness, 30-minute category freshness, shared pending requests and bounded reload persistence. Stale cards remain visible while refreshing; category loading does not block products. Checkout invalidates product result caches. Public snapshots are display data only; live buying checks remain separate. Actual API navigation/reload reuse has passed. Review this local work before committing/pushing when requested; bounded featured API queries and server filtering/pagination remain backend follow-ups for first-visit speed.

**Recovery usability checkpoint:** An uncertain stored checkout now checks saved history automatically. The shopper can explicitly identify the earlier saved order, or acknowledge the history and choose Continue to checkout. Resolution is persisted and protected against an active/newer checkout in another tab. Viewing history alone does not imply that an order was confirmed. Backend timeout/idempotency work remains open.

**Checkout synchronization checkpoint:** Successful POST /checkout now registers its server receipt with account-scoped order state while clearing the shared cart/count. My orders refreshes on checkout notifications, window focus and explicit refresh, and shows newly confirmed orders while fetching history. Confirmation retains the saved receipt if a subsequent read fails. Already-open cart/orders tabs and reload persistence passed an actual API test. Backend rollback/unknown outcomes must preserve the cart and require recovery; the transaction timeout remains unresolved. Product catalogue caching follows this correctness checkpoint.

**Product-card entry fix:** `/products` now loads API inventory even before an area is selected; that view explicitly has no distance filter. Selecting a mapped area keeps nearby/expanded discovery. Homepage Featured Products also uses API inventory with the existing category carousel, up to ten available products in each of up to three categories. Recent Finds lists viewed live products only, without sample filler. This removes the default sample-card dead end before checkout; preview store/detail data remains separate from purchasable API IDs.

1. Review live buying at http://localhost:5173/products/live/6 using a buyer account. TEST Cart rice 500 g costs KSh 150 per 500 g; selecting 1 kg sends productId=6 and quantity=2. TEST Cart water 1 L and 2 L are separate product IDs 7 and 8. These are development fixtures, not real offers.
2. Review /cart → /checkout → /checkout/:checkoutId with a signed-in buyer and TEST products. Select a saved browser address or add another, review quantities and totals, and place an order. Verify the cart clears and My orders contains each shop's order. Payment and delivery charges are explicitly outside this API flow.
3. Share the observed Prisma P2028 transaction timeout with the checkout backend owner: the first two-vendor request exceeded the default 5,000 ms transaction limit (5,370 ms), rolled back, and left the cart/stock unchanged. A later attempt succeeded. Review transaction duration and error handling before launch; do not mask the problem with automatic checkout retries. Server idempotency is still needed for dependable retry across devices.
4. Verify live delivery progress using the saved per-vendor order IDs: vendor Ready, assignment, pickup and Delivered. Keep these separate from checkout completion and payment. Record the review/commit checkpoint, then push only when requested.

**Next build order**

1. **Hire a tasker (`/errands`) · Preview built locally** · Six searchable errand types, request/review form, locations, timing, contact details and optional fee budget. Become a tasker remains a separate information section. Shared browse navigation, hero, buttons, theme and footer are reused. Agree the tasker request/assignment contract before enabling a real request; the current rider-delivery endpoints cover assigned product deliveries, not general errand hiring.
2. **Sell on Chiro (`/sell`) · Built locally; live verification pending** · Public seller introduction, application guidance, sign-in/register return paths, validated business/contact/location form, review/submit and returning application status. Reuse POST /vendors, GET /vendors/me and auth profile/locations endpoints. Pending/rejected states do not offer publishing; approved status links to the existing workspace. Service-provider publishing and rejected-application editing/resubmission remain unbuilt.
3. **Public store (`/vendors/:vendorId`) · Preview built locally** · Shared owner/store introduction, sample visit information, store-scoped product catalogue/search/filters/sort/pagination and existing cart/wishlist controls. Product supplier links and the Store profile tab open the matching store; product return links preserve its results. A public store/catalogue API is still needed. Vendor/admin portal ownership is unchanged.

### 1. Homepage (`/`) · Built on the feature branch

Keep the homepage available as the entry point for catalogue checks. Track PR review and merge separately from page development.

### 2. Product listing (`/products`) · Sample catalogue built

- **Discovery added locally** · Shared browsing-area picker on the homepage, listing and product details. County → town → neighbourhood selection works without GPS; optional GPS suggests the closest mapped neighbourhood within the chosen town, with explicit confirmation/correction. Guest/account browser selections are separate from delivery addresses. Choosing an area loads GET /products with locationId and scope; Nearby means about 3 km from the selected neighbourhood centre. Expand search includes farther products, closest first by default. Unmapped areas explicitly show unmeasured results. No selected area retains the labelled demo catalogue.
- **Live catalogue boundary** · Category and price filters, nearest/price sorting, available-stock filtering and 12-item pages use adapted public records. Unsupported rating/promotion/subcategory filters are identified rather than invented. Live details use /products/live/:apiId and recheck GET /products/:id, optionally with locationId. Product 404s show the missing-product state; missing-location and server errors retain retry/error handling. Wishlist snapshots preserve saved labels but are never stock authority. Live product cards/details connect to the authenticated cart and order-only checkout.
- **Pilot limitation** · The API supports single-category filters and does not yet supply the complete UI sorting contract. Fetch all public result pages before frontend multi-category/price filtering and pagination. Replace this aggregation with agreed server filtering, sorting and pagination before scaling the catalogue. Product details and carts do not use this listing aggregation; they consume their dedicated endpoints.

- **Already verified** · The homepage electronics banner opens a filtered catalogue. The results persist on refresh, the correct sample product opens from its card, and a search with no matches shows an empty state. These checks passed at phone and desktop widths.
- **Built** · The Shop hero spans the viewport beneath the browse header and keeps the product results in the centred catalogue container.
- **Built** · The listing shows the active search or category, combines checkbox filters with a KSh slider, and supports relevance, price, rating, and newest-first sorting with labelled sample data. The empty state links back to all products.
- **Move on when** · A shopper can search or open a category from the homepage, tell which results they are looking at, recover from zero matches, and open the correct product. Check mobile, desktop, and a refresh of a filtered URL. [Shopper #7](https://github.com/isikamonica-lgtm/chiro/issues/7)

### 3. Product detail (`/products/:productId`) · Preview built

- **Already verified** · A sample product opens by ID and survives refresh. The page shows its name, vendor, locality, price and unit. An unknown ID shows the missing-product state.
- **Built** · Show the shared product photo, availability, buying unit, quantity and subtotal. Add Description, Reviews and Store profile tabs. Back to results restores the catalogue settings.
- **Built** · Support loose products sold by weight or volume and packaged products sold by count or selectable pack size. Show seller-defined sizes above the whole-number quantity input and cap the selected size count using stock and seller limits.
- **Live buying controls** · /products/live/:apiId adds the existing product ID and base-unit quantity to the API cart. Weight/volume amount buttons multiply the selling unit; after adding, the shared quantity stepper edits the saved line and zero removes it. Separate bottle records remain separate lines. Vin confirmed stock as the limit, with no separate max-per-order field. Media galleries remain a separate catalogue dependency.
- **Move on when** · Product identity, pricing, and availability agree across the listing and detail pages, and a missing product still offers a route back.

### 4. Cart (`/cart`) · Live connection built locally

- **Built** · Add the selected product and size, list the cart items, edit quantities, remove lines, and show the subtotal. Preserve the preview cart across refreshes. Check stock and seller limits across measured sizes.
- **Live flow** · Authenticated buyers use GET /cart, POST /cart/items, PATCH /cart/items/:id and DELETE /cart/items/:id. Server quantities, stock, prices, line totals and cart total drive the display. Cart unit and imageUrl now come directly from the cart response; no public catalogue request supplements cart rows. Null/unsafe image URLs use the existing placeholder. Empty/missing unit data produces a refreshable response error rather than an invented unit. Busy controls prevent overlapping writes. Failed/uncertain writes require refreshing before another attempt. Account switches clear the previous in-memory snapshot; browser-tab notifications and window focus refresh the current buyer cart.
- **Checkout handoff** · Proceed to checkout is enabled for a ready, nonempty buyer cart with available quantities. Backend cart unit/image fields and purchased-unit snapshots are available. Historical order rows retain the migration's item default; do not infer former selling units from mutable product data.

### 5. Checkout (`/checkout`, `/checkout/:checkoutId`) · Live connection built locally

- **Built** · Buyers select an existing browser-saved address or enter another. Saving is optional. Combine recipient, address and optional directions into the API's 200-character deliveryAddress field without truncating; send deliveryPhone separately. Review the API cart grouped by shop and re-fetch it immediately before submission. A changed price/unit/quantity/total requires another review; stock and availability remain backend authority.
- **Submission and confirmation** · Place order calls POST /checkout once per explicit action. Successful checkout clears the shared cart count and opens GET /checkout/:checkoutId. Refresh reads the saved record without posting again. Confirmation shows purchased units/prices, per-shop statuses and links to /account/orders?order=:orderId. Guests sign in with a return path; other roles cannot submit buyer checkout.
- **Uncertain results** · Disable concurrent writes; use a persisted account-specific attempt and a Web Lock where supported. Network/server errors or unreadable success responses require checking latest orders before another attempt. Reload does not resubmit. The user must explicitly acknowledge possible duplication to start over. This browser guard is not server idempotency and cannot guarantee duplicate prevention across devices.
- **Next dependencies** · Address-book persistence remains browser-scoped until a user-owned address API exists. The current checkout has no payment or delivery-fee contract, so display those limitations and do not claim paid status or free delivery. Resolve the intermittent five-second backend transaction timeout, then verify live per-vendor delivery progression. There is no held-price guarantee between the preflight cart read and the transaction; confirmation uses the saved server total.

### 6. My account (`/account`) · UI and profile API built

- **Built** · Shared desktop account sidebar and a full mobile menu that opens each section as a separate screen with a back link. Overview summaries, optional profile photo, contact editing, address book and recently viewed section. My orders reads GET /checkout with compact mobile rows, Ongoing / Delivered and Cancelled groups, five-order pagination and vendor item/delivery details. Development preview uses labelled sample orders. Wishlist is connected across shopper surfaces using browser storage; password changes remain pending.
- **Next dependency** · Configure Cloudinary in each deployed API environment; development profile uploads were verified. Connect address management to user-owned backend records. The current order API returns all checkouts; add server pagination when history grows.

### 7. Wishlist (`/wishlist`, `/account/wishlist`) · Browser-backed flow built

- **Built** · Shared save/remove hearts on product cards and product details. Account and header counts update with the same state. Wishlist rows reuse product photos and cart buttons; include empty, unavailable and out-of-stock states and eight-item pagination. Keep guest and account lists separate and synchronize open tabs.
- **Next dependency** · Add authenticated wishlist read/save/remove endpoints and connect real catalogue IDs for cross-device persistence. Current saved IDs live in this browser only.

### 8. Cloudinary media · Live development flow verified

- **Built** · Authenticated owner-scoped Cloudinary uploads and profile saving; a vendor Photos & media workspace at `/vendor/media` for store photos and six-file product galleries. The first gallery item is an image cover. Saved media appears in the live product detail gallery and store introduction. Uploads, save/retry, and public display passed the real development browser → API → Cloudinary → database check; 12 isolated backend tests passed. The test cloud files were cleaned up. All ten development migrations are applied.
- **Next dependency** · Configure each deployment's API credentials and apply the gallery/store migration there. Add a retention/deletion job for detached originals. Public full store pages and private service-request media require their own contracts. Follow [the media setup guide](../../api/docs/media.md).

### 9. Find services (`/services`) · Sample catalogue built

- **Built** · Shared product/services catalogue structure with 16 sample service/provider listings, dedicated service details routes, favorite hearts, existing navigation category/subcategory links, search, starting-price range, ratings, service modes, sorting and 12-item pagination. Mobile filter/sort sheets and shared footer are included.
- **Next dependency** · Connect service listings and provider publishing to the stored service-category hierarchy and public `/service-categories` route. Agree the services/provider API and booking/contact flow. Replace fictional provider records and category illustrations with approved real profiles and media. Nearby results need a location contract; the preview does not claim measured distances or live availability.

### 10. Service details and saved services · Preview built

- **Built** · /services/:serviceId shows provider and service information with pricing, scope, locality, service modes, similar services and a favorite heart. The account/guest wishlist has Products and Services tabs; product saves are preserved and service saves use separate account-scoped browser storage. Combined counts reflect both types across navigation.
- **Next dependency** · The booking-request form and review preview are now built in step 11. Agree the booking API and provider acceptance/quote states before enabling submission or showing reserved appointment slots.

### 11. Quote request (`/services/:serviceId/book`) · Form, conversation and quote preview built

- **Built** · Supported service modes, EAT date/time preferences, description, contact details, saved/one-off addresses, optional photo previews, review/edit and explicit text draft saving. Drafts are scoped to user/service. Drop-off does not require or show the customer's home address; photos are not uploaded or retained after reopening a draft.
- **Built** · Request a quote entry, review-to-conversation preview, local request messages and a reusable structured sample quote card. Quotes show scope, itemised costs/total, appointment, turnaround and expiry. Customers request changes, decline or accept a version, then see payment pending. Revisions require fresh acceptance; expired quotes/elapsed appointment windows cannot be accepted. Returning to review preserves the conversation; editing the request resets it.
- **Next: provider quote creation** · Coordinate a provider-owned request inbox, request conversation and quote composer with the provider workspace owner. Agree immutable quote versions, expiry, transport/material charges and appointment confirmation with the backend owner. Do not treat sample responses as provider offers.
- **Then: live acceptance and payment** · Connect authenticated request/message/private-media APIs, server-validated quote acceptance and payment initiation/verified confirmation. Confirm a booking only after successful payment and availability checks. Send quote request and Pay and confirm booking remain disabled until connected.
- **Then: My bookings** · List quote requests and their conversations, awaiting-quote/revised-quote/payment-pending/confirmed states, and later service progress/cancellation. This remains separate from product order history. No appointment has been reserved by the current preview.

### 12. Service requests and draft access · Browser-local draft view built

- **Built** · Account → Service requests with Drafts, Active requests and Bookings tabs, plus /service-requests for guest access. Services and quote requests link to this view. Save and finish later returns to the correct draft list; Continue editing restores the form and confirmed Delete removes only the current scope's draft. Saved timestamps, legacy drafts, six-item pagination, unavailable services, storage errors and cross-tab changes are handled.
- **Built** · Bounded, scrollable conversation history with the composer outside it, long-message wrapping, bottom-following and a New messages indicator while reading earlier messages. Demo controls are collapsed separately from the normal review actions.
- **Next dependency** · Connect authenticated server-owned drafts, sent requests, request conversations/unread counts and provider quote responses. Active requests and Bookings currently explain this boundary; sample conversation activity is never listed as a submitted request. Photos need private media storage before drafts can retain them across visits. Guest-to-account draft transfer requires an explicit user choice rather than automatic copying.

### 13. Profile dropdown navigation · Built

- **Built** · Shared profile menu across homepage, browse and shopper-flow headers. Guests can sign in/create an account with return paths preserved and open their guest wishlist. Signed-in users can open account, orders, service requests, wishlist, recent products, addresses and profile settings, or sign out. The homepage profile control lives in the sticky logo/cart row. Mobile Wishlist lives in this profile menu rather than the categories menu; desktop and shopper-flow heart shortcuts remain. Mobile controls and dropdown positioning stay within the viewport.
- **Pending** · Inbox and Vouchers remain unbuilt and are not exposed as dead links. Service request replies are planned under Active requests once their backend is connected.

### 14. Shared scroll and loading experience · Built

- **Built** · New page paths and browser history navigation start at the top. Explicit section links still reach their targets, while query-only filters and pagination keep their existing scroll behaviour. One shared initial-load logo animation fades into the page; subsequent page changes show a spinner and page name through lazy-module loading. Reduced-motion and failed video playback have fallbacks. The intro runs once per document load, including refresh, and not on internal navigation.
- **Account data loading** · Profile/location and order-history reads also hold the shared loader until their data resolves or errors. Independent loading tokens handle module/data handoffs and clean up on navigation/unmount; retry reactivates the spinner. Cached account modules still show data-loading feedback.

### 15. Hire a tasker (`/errands`) · Entry and request preview built

- **Built** · Shared full-width catalogue-style hero/header/footer, existing tasker image, six reusable errand-type cards, header search with URL-backed query/type selection and empty-result recovery. Categories cover shopping lists, parcels, laundry transport, documents, local collections and other errands. Selecting a category takes the shopper to the request form. The footer's Tasker opportunities link opens the separate Become a tasker section.
- **Built** · Description, collection point where required, destination/task location, flexible or scheduled EAT timing, optional tasker-fee budget and contact details. Default address/contact values come from the current account/guest address reader without mutating the address book. Review/edit validates required fields and elapsed date/time choices. Request a tasker remains disabled; this preview sends nothing and is not retained after leaving/refreshing.
- **Next dependency** · Confirm general errand request IDs/fields, tasker eligibility/onboarding, request assignment, pricing/expense agreements and progress updates with the backend/tasker owners. Existing shop-order rider endpoints are not a general errand-hiring contract. Cross-visit drafts need an explicit account access path before persistence is introduced. Public seller entry remains the next page build.

### 16. Sell on Chiro (`/sell`) · Entry, application and status flow built

- **Built** · Updated shared browse header with category menu, search, cart and profile dropdown; full-width hero, existing vendor image, benefits, application/review guidance, FAQ and footer. Guests can sign in or register with a return path to the application section.
- **Built** · Read the signed-in profile, business areas and any existing vendor application. New applicants provide businessName, optional description, normalised phone, locationId and shop coordinates using GPS or manual entry. Validate and review before the explicit POST /vendors action. Display a receipt only after a readable server response. Return visits/check updates use current server status, not a browser flag. Approval opens the existing /vendor workspace; pending/rejected records cannot submit again.
- **Verified with intercepted API responses** · Authenticated payload shape, double-submit guard, pending receipt/refresh, approval/rejection, phone/coordinate validation, GPS denial, failed/malformed responses, empty/error location recovery, duplicate recovery, session expiry and responsive layouts. Real environment/API/database verification remains outstanding; backend and provider/admin portals were not modified.
- **Next dependency** · Verify this flow against the shared API with the backend/application owner. Confirm service-provider publishing and application amendment/resubmission contracts before exposing those actions. Continue next with /vendors/:vendorId rather than expanding the seller/admin portals here.

### 17. Public store (`/vendors/:vendorId`) · Sample store/catalogue preview built

- **Built** · Stable IDs for the five existing fixture businesses, shared StoreIntroduction with optional owner portrait/story and visit details, sample-data label, shared browse header/footer and missing-store recovery. The product Store profile tab reuses the introduction rather than duplicating its design.
- **Built** · Store-only header/mobile search, available-product results, relevant category filters, shared price/rating/promotion filters, sorting and eight-item pagination. Reuse ProductCard and its existing cart/wishlist state. Product supplier links and Visit store connect the page; product details and recommendation links preserve a validated store return path and query across refresh. Global Shop behaviour is retained.
- **Next dependency** · Agree a public approved-store endpoint, stable backend vendor IDs, public owner/story/photo/visit fields and store-owned public product IDs with the backend owner. Do not expose private application/contact/location fields by treating the authenticated vendors/me response as a public profile. Replace fixture mapping at the data adapter, then verify live stock, cart and wishlist integration.

### What can move next when its dependency is confirmed

| Work                                      | What is verified today                                                                                                                                                                      | What makes it ready to pick up                                                                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Live catalogue and nearby discovery       | Public nearby/expanded search, manual/GPS-confirmed area selection and direct product details are connected.                                                                                | Review the issue #7 acceptance checklist; listing filter/sort pagination remains a scaling improvement.                                                                  |
| Sign in and account creation              | Existing forms call login/register; actual buyer sign-in return paths and cart account isolation have passed browser/API checks.                                                            | Complete the separate account-creation/profile/address acceptance checks; server-owned address storage remains pending.                                                  |
| Live cart (`/cart`)                       | Authenticated add/read/update/remove, stock limits, server totals, direct unit/image fields and persistence are connected.                                                                  | Review the cart/checkout checkpoint and resolve the observed transaction timeout before launch.                                                                                               |
| Checkout → order tracking → order history | Live checkout, saved confirmation and account order links pass browser/API checks. My orders shows status filters, pagination and purchased units.       | Verify live vendor/rider delivery progression; resolve intermittent transaction timeout. Payment, delivery fees and server idempotency remain separate contracts.                                  |
| Public store and shopper entry pages      | Public store uses fixture profiles/inventory; Hire a tasker has a request preview; Sell on Chiro is wired to the existing application API contract and verified with intercepted responses. | Provide the public store/catalogue contract and verify seller submission/status against the shared live API. General errand hiring still needs its own backend contract. |
| Vendor, admin and rider workspaces        | Separate teammate screens remain under their owners; their live integrations are not certified by these shopper-page checks.                                                                | Confirm the relevant route and API handoff before changing those workspaces.                                                                                             |

Put one current page, its acceptance check, and any confirmed blocker in the existing GitHub issue. Record **UI verified with samples** or **verified with the API**, whichever was actually tested. Update the next step when its dependency is confirmed.

## Deadline checkpoints

Use 4 December to check which integrated flows the team can rehearse. If the endpoints are available, run the two-vendor checkout and manual delivery scenario. Record any part still using sample data.

On 5 December, verify the available deployed flow, record the exact build and known gaps, rehearse, and submit by **11:59 p.m. EAT**. Keep the full release acceptance checks below as the team target.

## Community guides · Deferred build sequence

Use three entry points. The Help Centre holds the guide content. The shared footer links to the main topics across public pages. Selected pages link to one or two guides that answer a question at that point in the flow. Pick this work up after the core shopper flow, or when the team schedules it separately.

| Entry point       | Placement                                                                | First links                                                                                |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Shared footer     | Within the existing MarketplaceFooter link groups                        | **Shopping guide**, **Orders & support**, **For local businesses**, **For taskers**        |
| Help Centre       | Replace the placeholder at `/help`                                       | Group the full guides under the same headings as the footer.                               |
| Product detail    | Below **Continue shopping**, after the product discovery sections        | **How to buy by size**, **Delivery & pickup**                                              |
| Cart and checkout | Near the order summary once those screens are available                  | **Delivery & pickup**, **How do I pay?**                                                   |
| Orders            | Near the order status or support action once order tracking is available | **Understand your order status**, **Report an order problem**                              |
| Sell and Errands  | Beside the relevant onboarding action                                    | **How seller approval works** on Sell, **How tasker pickup and delivery works** on Errands |

1. **Prepare the first articles.** Reuse the explanations already in the homepage guide. Start with **How to shop nearby**, **How to buy by size**, and **Delivery & pickup**. Give each article a short answer, the steps a reader needs, and one next action. Use the sample rice listing to explain size and quantity, and explain how preparation can differ across stores in the same order.
2. **Build the Help Centre.** Replace the placeholder at `/help`. Keep articles in one shared content list with a stable ID, title, audience, body, and optional action. Start with direct links such as `/help#buy-by-size` and `/help#delivery-and-pickup` so both the footer and product pages can reach the same article.
3. **Update the shared footer.** Group links by audience and point each one to its published guide or live destination. Keep policy links in the bottom row and add each when the team publishes the corresponding policy.
4. **Add the reusable page section.** Build a compact **Helpful guides** component that receives a list of guide IDs. Add it to Product detail first, then reuse it on Cart, Checkout, Orders, Sell, and Errands as their destinations become available. Keep the full explanations on `/help`.
5. **Add operational guides as the team confirms each flow.** Check payment methods, order tracking, support contact details, returns, seller approval, and tasker onboarding against the relevant team decisions before publishing instructions or linking actions.
6. **Verify the first release.** Follow the same guide from the footer and a product page. Confirm direct links survive refresh and reach the intended heading below the sticky header. Check keyboard navigation and readability on mobile, desktop, and in both themes.

## Implementation reference

### Existing shopper routes and development checks (#7)

| Routes                                                       | Navigation in place                                                                                                                                                                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                          | The homepage owns its layout. Its utility bar includes Shopping helpline, My orders, and Sign in. The landing section uses the vendor photo as a background, a category overlay, and entry cards for Products, Services, and Errands. |
| `/products`, `/products/:productId`, `/services`, `/errands` | The shared browse header uses the full wordmark as the home link, a hamburger menu, scoped search, and cart. The hamburger menu offers Products and Services. Enter Errands from the homepage.                                        |
| `/sell`, `/help`, `/account/orders`, `/sign-in`, `/cart`     | A compact shared header provides the home link. The seller entry adds Sign in.                                                                                                                                                        |

Both category menus read the [local fixture](../src/features/browse/categories.fixture.json). Category links pass `category` and `subcategory` in the URL. Search passes `q` to the route for the current area. The browse menu restores the applicable filter selection when reopened.

1. **Run the frontend** from the repository root with `npm --prefix web run dev`. If dependencies are missing, install the locked dependencies with `npm --prefix web ci` first.
2. **Check the navigation** on desktop and mobile. Open the menu with a keyboard, choose a subcategory, submit a search, and refresh the destination. Run lint and build before opening a PR for [#7](https://github.com/isikamonica-lgtm/chiro/issues/7).
3. **Continue with the product listing, then product detail.** The sample catalogue and product details support the Recent Finds flow. Services, Errands, and the utility destinations still use placeholders. Confirm the API's category identifiers, slugs, order, and image fields before replacing the fixture. Add shopping location with nearby discovery and fill in the helpline once the number is confirmed.

In parallel, **Frontend B** can build the `/sell` form and the vendor review list using matching sample applications. Center the first handoff on one vendor moving from **Pending** to **Approved**. Agree on any shared `App.tsx` edits before opening overlapping PRs.

### Routes and API examples

- [ ] **Frontend A and Frontend B** agree on layouts, route groups, shared components, and auth redirects before adding pages to `App.tsx`.
- [ ] **Backend A** supplies example responses for sign-in and permissions, vendor approval, product listings, and nearby search. [Auth and approval #2](https://github.com/isikamonica-lgtm/chiro/issues/2) · [Catalogue #3](https://github.com/isikamonica-lgtm/chiro/issues/3)
- [ ] **Backend B** supplies examples for cart updates, checkout success and stock conflicts, and delivery updates. Both frontend owners agree on the buyer-visible status labels. [Cart and checkout #4](https://github.com/isikamonica-lgtm/chiro/issues/4) · [Delivery #5](https://github.com/isikamonica-lgtm/chiro/issues/5)
- [ ] **Integrator** agrees with both frontend owners on demo accounts, test data, and when the first preview build will be available.

**Done when** both frontend owners can use the same IDs, payload examples, and order statuses in their screens. Use fixtures behind the same data interface while an endpoint is still in progress.

### Shared frontend foundation

- [ ] Add vendor, rider, and admin layouts in `src/layouts/` as those workspaces take shape. Register their route groups in `App.tsx`. Give the homepage its own layout and share the navigation where appropriate.
- [ ] Implement shared sign-in and session handling in `src/features/` with API calls through `src/lib/`. Protect workspaces by role and return shoppers to their intended page after sign-in. The API enforces access to individual accounts, shops, orders and deliveries.
- [ ] Reuse shadcn primitives from `src/components/ui/` and put cross-role interface components in `src/components/shared/`. Support light and dark themes, keyboard access, and clear loading, error, and empty states.
- [ ] Keep route-specific components in the owning area's page folders. Remove a folder's `.gitkeep` when its first source file is added.

**Done when** public pages can be opened while signed out, a signed-in user reaches the correct workspace, and an account with the wrong role sees an access-denied state.

### Shopper acceptance checks · Frontend A

- [ ] **Home and discovery** · Build `/`, `/products`, `/products/:productId`, and the public shop page at `/vendors/:vendorId`. Wire the homepage category banners to filtered results. Use real listings when connected. Recent Finds shows labelled sample products before the first view, then switches to browsing history.
- [ ] **Location and accounts** · Add manual area selection to the header first, then connect nearby search and the option to widen beyond about 3 km. Add device location with a manual fallback. Build `/sign-in`, `/sign-up`, and `/account`, then verify the shopper returns to the original page after sign-in.
- [ ] **Cart and order pages** · Connect **Add to cart** on product details, then build `/cart` with product lines and quantity controls. Build `/checkout` and verify a stock conflict leaves the cart available for correction. Use the order returned by checkout to open `/account/orders/:orderId`. Add the history page at `/account/orders` once the detail page can show one order reference with separate vendor statuses.
- [ ] **Homepage handoffs** · Connect **Sell on Chiro** to `/sell`. Keep **Find services**, **Hire a tasker**, and **Become a tasker** informational until the team assigns ownership and confirms the booking and registration scope.

**Done when** a shopper can choose a location after declining device access, widen a search to include a result outside 3 km, and see **Delivered** for one vendor and **Preparing** for another under the same order. [Shopper #7](https://github.com/isikamonica-lgtm/chiro/issues/7) · [Checkout and tracking #8](https://github.com/isikamonica-lgtm/chiro/issues/8)

### Vendor and admin acceptance checks

- [ ] **Service-area rollout** · `/admin/locations` and admin-only CRUD are built locally. Admins can add and edit the county → town → neighbourhood hierarchy and delete only areas without children, users or vendors. The UI requires typed-name confirmation; the API checks links again on deletion. The project lead confirmed a live create/delete check. New areas become public immediately in this first slice. Draft/Active controls and a separate clean production database remain rollout steps.
- [ ] **Categories** · `/admin/categories` has Products and Services tabs. Products list linked-product counts and support create, rename and guarded delete; public catalogue caches invalidate after changes. Services have a separate stored top-level/subcategory hierarchy with name, description and Active/Inactive controls; the public service-category route returns active groups and children. No live service listing model exists yet, so the Find services preview still uses fixtures and no service-provider offer is linked to these categories. Mocked mobile flows passed both tabs. Verify one real admin round trip per tab before deployment; do not delete existing production categories for testing.
- [ ] **Vendor application and admin review** · The `/sell` application/status form and `/admin/vendors` queue/detail are built locally. The admin page reads the real Pending, Approved and Rejected lists and confirms approval or reasoned rejection through the admin vendors API. A live admin login and pending-list read passed; controlled browser checks passed for both decisions and mobile layout. Next, verify an actual approval with a team-owned test application and confirm the approved vendor can publish while pending remains restricted. The current API cannot reverse decisions or resubmit rejected applications.
- [ ] **Vendor catalogue and orders** · `/vendor/products` now reads the vendor's live catalogue and product categories, and supports create, edit, hide, republish and stock changes through the vendor API. The existing `/vendor/media` page attaches photos and videos after product creation. Verify an approved vendor can publish an in-stock item and that it appears in `/products`; verify a pending vendor cannot list products. Next add the vendor order list, detail and **Ready for pickup** action. Connect monthly product performance after verifying a completed order. The `/vendor` overview and insights still show sample figures.
- [ ] **Admin order management** · `/admin/orders` now lists live store orders with status and unassigned filters, ten rows per local page, deep-linked detail, and confirmed rider assignment/reassignment. Delivered and cancelled orders cannot be assigned. Desktop/mobile browser checks passed with mocked API responses; verify one team-owned development order against the live API before rollout. The API returns all matching rows, so server pagination remains a scale follow-up.
- [ ] **Admin user management** · `/admin/users` now uses live user search, role filtering and server pagination with confirmed suspend/reactivate actions. Self-suspension is disabled in the UI and blocked by the API. Mocked phone/tablet/desktop checks passed; verify a controlled live test account before rollout. Suspension reasons and admin audit history remain separate backend work.
- [ ] Use the common status labels for order preparation, readiness, and delivery. Show permission or request errors with a way to recover where applicable.

**Done when** an applicant can see their review status, an approved vendor can publish a product and mark their items ready, and an admin can assign a rider from the order detail. [Vendor and admin #9](https://github.com/isikamonica-lgtm/chiro/issues/9)

### Rider acceptance checks · Frontend B

- [ ] Build the assigned list at `/rider/deliveries` first, then link a list item to `/rider/deliveries/:deliveryId`. Show pickup, drop-off, and handoff details from the same assignment created in the admin workspace.
- [ ] Let the rider record **Picked up** and then **Delivered**. Keep the last confirmed status visible and offer a retry if the update fails. The current MVP uses manual assignment.

**Done when** an assigned rider can complete the delivery, an unassigned rider cannot access it, and the buyer sees the update against the correct vendor. [Rider workspace #10](https://github.com/isikamonica-lgtm/chiro/issues/10)

### Integration, verification, and rehearsal · All five teammates

- [ ] Capture each issue's working flow and one relevant failure or permission case in its PR. From `web/`, run `npm run lint` and `npm run build`.
- [ ] On the deployed site, test desktop and mobile layouts in both themes, refresh a nested page, and check signed-out and wrong-role access to protected routes.
- [ ] Rehearse together. An admin approves a vendor, the vendor publishes an in-stock product, the shopper finds nearby stock and orders from two vendors, the admin assigns a rider, and the buyer sees one fulfilment delivered while the other is still preparing.
- [ ] The Integrator records the tested build, deployed URLs, and known limitations for the PLP submission. [Release #11](https://github.com/isikamonica-lgtm/chiro/issues/11)
