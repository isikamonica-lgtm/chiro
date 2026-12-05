# Chiro frontend build log

Use this log to record build decisions, errors, fixes, and workarounds that may affect another teammate or a future pull request. Link to the relevant issue or PR when available. Keep unresolved questions visible until the team records an outcome.

## Entries

### 2026-12-05 · Homepage featured services and tasker profiles

- **Placement** Add Featured services and Our taskers directly after Featured Products, before the existing errand/seller callouts. Use the Featured Products carousel styling: a forest panel for services followed by a clay panel for taskers, with the same rounded frame, spacing, responsive card widths and side arrows.
- **Reuse** Extract the existing CategoryProductCarousel mechanics into a generic FeaturedCarousel with typed items and a card renderer. CategoryProductCarousel becomes a small product adapter; services and taskers use the same shared slider. Include ten sample services and eight sample tasker profiles so both rows slide beyond the first four. Reuse ServiceCard, including its existing favorites, price, provider information and details link. Reuse shared Button variants, theme tokens and lift-on-hover behaviour rather than restyling controls.
- **Tasker component** Add reusable TaskerCard and a separate typed sampleTaskers source. Cards show sample names, locality, introduction, supported errand types and an initials/photo slot. Keep photo URLs optional; initials avoid inventing actual owner portraits. Links open the existing /errands?type= flow for an example skill. They do not select or assign the pictured person, and no tasker profile route, rating, verification status or live availability is invented.
- **Motion and access** Preserve 30-second one-card auto-advance, seamless duplicate-buffer wrap, mouse-hover/focus suspension and reduced-motion handling. Keep arrows absolute and translucent; no pause button. Hidden duplicate cards have no tab stops, including service wishlist and detail links.
- **Slider verification** Follow-up browser checks passed at 320, 390, 768 and 1440 pixels for forest/clay panels, ten services/eight taskers, repeated next/previous wrapping, clone tab stops, wishlist state and no page overflow. A controlled browser-clock check confirmed 30-second auto-advance. Product carousel labels/controls remain available through the adapter. Visually reviewed the phone service panel and desktop tasker panel.
- **Data boundary** Services continue using the labelled sample catalogue. Tasker profiles are explicitly illustrative until a public directory/assignment contract exists. Section text identifies the booking preview boundary; no backend or database changes are included.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Initial browser checks passed at 320, 390, 768 and 1440 pixels for section order, no horizontal overflow, service wishlist synchronization, correct service details and tasker errand-type links. The slider follow-up checks cover both panel tones, next/previous, looping, clone tab stops and auto-advance. Visually reviewed desktop services and dark-mode tasker cards. Applied the React best-practices checklist: stable data keys, reusable components, semantic headings, accessible action names, effect cleanup and no additional network requests.

### 2026-12-05 · Shared scrolling utility strip and browsing area

- **Layout** Extract ShopperUtilityBar and reuse it above the homepage and shared browse header, including products/details, services and taskers. Move the browsing-area picker out of the sticky logo/search row into the forest-green strip beside the helpline, Help & support and My orders. Use a single row on wide screens and a separate full-width area row on smaller screens; retain the existing mobile visibility rule for Help & support.
- **Scroll behaviour** Keep the utility strip in normal document flow. It scrolls away while the logo/search/cart/account header remains sticky at top zero. Restore the catalogue filter sidebar's normal sticky offset now that the browsing-area row is no longer inside the sticky header.
- **Interaction** Reuse the existing dialog, manual/GPS confirmation and stored area. Selecting or clearing an area while on services or taskers preserves that page instead of redirecting to Shop. The shared selection does not imply that the fixture service/tasker listings are geofiltered; live nearby results remain implemented for products only.
- **Checks** Production build passes. Lint retains the two existing portal Date purity warnings. Browser verification covers the shared strip, scrolling/sticky positioning, horizontal overflow and picker context on phone, tablet and desktop widths.

### 2026-12-05 · Integrate merged search API and verify development data

- **Branch integration** Fetch origin and merge origin/main into branch/frontend-a as 1ab4659. Temporarily stash tracked/untracked work, then apply it without conflicts. The safety stash 4b766d6 remains available; existing api/.gitignore and all uncommitted discovery work are preserved. No push or frontend feature commit was performed.
- **Database setup** The user confirmed the configured hosted Neon database is a development/test database and authorized migrations and test data. Apply the existing 20261205052828_add_product_unit migration, regenerate Prisma, and run the existing repository seed: 14 locations and eight categories; no admin account was created. Add two explicitly labelled TEST discovery vendor accounts/approved shops and five TEST products, using reserved example.invalid addresses and random hashed passwords. Do not alter existing unrelated accounts or offers. Test fixtures are not production content and should be removed or replaced before launch.
- **Reproduction** Open http://localhost:5173/products and select Nakuru → Nakuru Town → Milimani (location ID 3). TEST Chiro Discovery near shop has rice at KSh 180/kg, water at KSh 60/bottle and an out-of-stock rice record. TEST Chiro Discovery far shop in Lanet has rice at KSh 150/kg and water at KSh 50/bottle. Nearby shows two available products; expanded search shows four, with Lanet 7.96 km away (rounded to 8.0 km in cards). Reused existing placeholder imagery rather than generating media.
- **Runtime** Start the compiled merged backend on port 1510; the existing Vite development server on port 5173 proxies /api to it. Backend process stdout/stderr are in the operating-system temporary folder as chiro-api-discovery.out.log and chiro-api-discovery.err.log. API and frontend production builds pass. The PostgreSQL client emits an existing SSL-mode deprecation notice; no credentials or connection settings were changed.
- **Story verification** Shopper chooses an area → Vite forwards the public request → Nest queries Neon and calculates distances → the frontend renders filtered results. Browser checks used the actual API and database, with no mocked network responses, at 390 and 1440 pixels. GPS denial was simulated to exercise manual fallback. Search, category/price filtering, nearest-first expanded results, zero-stock hiding, exact live details and refresh passed without page errors or horizontal overflow. The first test expected 7.9 km; the UI correctly rounded 7.96 to 8.0 km, and the assertion was corrected.

| Boundary        | Evidence                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI → API        | Confirmed area sends locationId=3 and nearby/all scope through the Vite proxy.                                                                            |
| API → data      | Existing migration/seed complete; public responses contain the persisted TEST vendor/product IDs and categories.                                          |
| Data → response | Nearby response contains the three near records, including stock-zero; expanded response contains five records and Lanet distanceKm=7.96.                 |
| Response → UI   | Browser renders two/four available records respectively; category, price and search narrow results and detail refresh retains the correct public product. |

- **Remaining boundary** The earlier local discovery API blocker is resolved. This does not connect live carts, checkout, service requests or sample public storefronts. Live cart controls remain disabled until their contract is integrated. Review the full issue #7 criteria before closing it; no GitHub status was changed.

### 2026-12-05 · Shopper browsing area and nearby public catalogue

- **Related work** [Shopper #7](https://github.com/isikamonica-lgtm/chiro/issues/7). Add the browsing-area control to the homepage, Shop and product details, separate from delivery-address settings. County/town/neighbourhood options come from public GET /locations with parentId. GPS only suggests a mapped neighbourhood in the chosen town; the shopper confirms or corrects it. Device coordinates are not persisted. Manual selection remains available after denial/failure. Guest and signed-in selections use separate browser-storage keys, with same-tab/cross-tab updates and an in-memory fallback when storage fails.
- **Public contract** Adapt the merged main branch GET /products response and pass locationId, scope and optional search. Nearby uses the backend's 3 km straight-line radius from the selected neighbourhood centre; Expand search includes farther records, nearest first by default. Missing map centres/distances are explicitly identified. Fetch all API result pages before client-side multi-category/price filtering, sorting and 12-item pagination; this is a pilot workaround until the server supports the full filtering/sorting contract. Hide stock-zero records. Do not invent rating, promotion or subcategory metadata.
- **Details and saved items** Use /products/live/:apiId and prefixed live IDs so backend numeric IDs cannot collide with fixtures. Recheck the public list on opening details; there is no public single-product endpoint in the inspected contract. Saved product snapshots retain display information across refreshes but cannot authorize purchases or establish stock. Live product cart controls are disabled and the sample cart rejects live records until its API/size contract is connected. Sample storefronts, services and homepage product collections remain labelled previews rather than being presented as distance-ranked public inventory.
- **Recovery** API failures show retry and preserve the selected area, without substituting sample records. Empty location lists explain how to return to the demo catalogue. Clearing the area returns to demo browsing. Areas without coordinates select expanded, unmeasured browsing; GPS suggestions do not save before confirmation. Existing unsupported filters are identified on live results.
- **Verification** Production build passed. Lint passed with the two existing portal Date purity warnings; Vite reports its large main bundle warning. Controlled-response browser checks passed at 320, 390, 768 and 1440 pixels: manual selection after GPS denial, 2 km versus 4 km coverage, nearest-first widening, zero-stock hiding, server-result aggregation/UI pagination, search/category/price filters, live details/refresh and wishlist restoration. Supplementary checks passed for GPS suggestion/explicit confirmation, unmapped areas, API error/retry, empty locations, corrupt browser data and cross-tab clearing. Reviewed desktop catalogue and phone picker screenshots.
- **Live blocker** Read-only local checks found GET http://localhost:1510/products returning 404 and GET /locations returning an empty list. The newer search API exists on origin/main but is not running locally with populated locations. No backend implementation, merge, migration or seed was performed. Coordinate that setup, then repeat acceptance checks against the real API before marking #7 Done. The unrelated existing api/.gitignore edit is preserved. Work in this entry remains uncommitted.

### 2026-12-05 · Public store page and connected store catalogue

- **Route and identity** Add lazy /vendors/:vendorId under the shared browse layout with full-width body/footer and Store loading label. Give the five existing fixture businesses explicit stable IDs, including Home Basics, and adapt product fixtures once to vendorId. Existing name/locality matching is a legacy-fixture fallback in the store resolver, not a URL slug generated from display names. The stores module imports product types only, avoiding a runtime dependency cycle.
- **Shared introduction** Extract StoreIntroduction from the product Store profile tab. Reuse its identity, owner portrait/story and public visit details on the store page. Missing owner information has an explicit fallback. The page identifies businesses, owners, hours and inventory as sample data; no real verification, opening status, distances or delivery fees are invented.
- **Catalogue reuse** Reuse CatalogueLayout, ProductCard, CatalogueFilters, sorting, MobileCatalogueActions and CataloguePagination. Allow filterCatalogue to receive a store-owned product source, defaulting to the original global inventory for existing callers. Store category options are scoped to its products. Use eight-item pages, available-stock filtering and empty-search/no-listings recovery. Existing price/filter semantics are preserved.
- **Search and navigation** Extend the shared search destination to store routes and label it Search this store on desktop/mobile. Preserve store filters on search and reset pagination. Link the product supplier and Visit store action to the stable store path. Product cards carry catalogueBase alongside catalogueSearch so details and recommendations return to the originating store/query. Validate return bases against known internal store routes to avoid external or malformed paths. Direct product links still return to the global Shop.
- **Integration boundary** All public profile/catalogue data are fixtures. The current vendor API provides authenticated application reads, not a public storefront contract; no API was invented or modified. Backend handoff must cover public approved-store data, consented owner media/story, visit fields and store-owned public products. Do not expose private applicant data by reusing vendors/me as a public endpoint.
- **Verification** Build passed and lint retains the two existing portal Date warnings. Browser checks passed at 320, 390, 768 and 1440 pixels for direct/refresh, owner details, store-only inventory/search/categories, wishlist/cart, store-to-product return context, Visit store, empty recovery, sort/pagination and missing stores. Additional checks covered all five fixture mappings, global Shop return links, supplier links, unsafe return-state fallback, Services/Errands regression and dark layout. Visually reviewed desktop and phone store pages. No backend code or the pre-existing api/.gitignore edit was changed.

### 2026-12-05 · Keep the shared loader active for account data

- **Cause** The route overlay covered lazy module downloads and the 220ms navigation interval, while AccountContent and AccountOrders used separate plain-text API loading messages. Once their code was cached or downloaded, the shared spinner could disappear before the account data was ready.
- **Fix** Render the existing RoutePending marker while account profile/locations and order history are loading. The shared loading context now registers independent tokens rather than a boolean, so module/data loading markers cannot prematurely clear each other. Each marker releases its token on success, error, navigation cancellation or unmount. Retry mounts the marker again; in-page save/photo actions retain their own existing feedback.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Browser checks with delayed/intercepted responses passed at 390 and 1440 pixels for first and cached account visits, profile/location completion, My orders, API errors/retry, cancellation during a pending navigation and expired-session redirect. Visually reviewed the phone account loader.

### 2026-12-05 · Align Sell on Chiro with current navigation

- **Correction** /sell was still assigned to the compact ShopperFlowLayout, leaving out the updated hamburger, search, cart and wishlist controls. Move the route into the existing BrowseLayout used by Products, Services and Hire a tasker. Include seller pages in its full-width body/footer handling so the seller hero and content keep their layout.
- **Shared behaviour** Reuse the full wordmark, sticky header, Products/Services category menu, desktop product search, mobile search modal, cart, desktop wishlist and guest/signed-in profile dropdown. Search from /sell opens the product catalogue. The seller application and status flow are unchanged.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Browser checks passed at 320, 390, 768 and 1440 pixels for category overlay without layout shift, profile/wishlist/cart access, sticky header and desktop/mobile product search. Visually reviewed the updated phone header.

### 2026-12-05 · Sell on Chiro entry, application and status

- **Public entry** Replace the /sell placeholder with a lazy-loaded seller page: shared CatalogueHero, reused vendor image, community-first introduction, benefits, approval steps, application entry and FAQs. Keep its compact seller header separate from shopping navigation, and add the shared footer/full-width page body to this section. Existing cart/account layout behaviour stays under its current branch.
- **Authentication and account context** Guests see Sign in to apply/Create account with /sell#seller-application return paths. The account-keyed workspace reads auth/me and auth/locations; an existing vendor profile is read through vendors/me. Do not mistake a failed status read for permission to create another application. Account changes abort reads/unmount the form; current session identity is checked before accepting async results.
- **Application contract** Reuse POST /vendors with only businessName, optional description, phone, locationId, latitude and longitude. Trim text, normalise phone separators to the existing 9–15-digit contract, validate a known location and finite coordinate ranges, then offer review/edit before submission. GPS runs only after clicking Use my current location; denied/unavailable GPS leaves manual coordinates available. GPS does not infer an administrative neighbourhood. No new API, database or portal implementation was added.
- **Submission integrity** Guard concurrent submissions and abort the in-flight request on form unmount. Do not fabricate a receipt for HTTP errors or unreadable responses. Keep inputs after failure and provide Check application status to recover an existing application after a duplicate or uncertain response. A successful server application changes the user's role; refresh auth/me without hiding the valid receipt if the role refresh fails. Unsubmitted entries are not stored and the form says so.
- **Status and publishing** Pending shows the administrator-review message, Approved exposes the existing /vendor workspace link, and Rejected shows the server review note. Returning to /sell and Check for updates read the current application. Pending/rejected records never offer another submit action. Rejected application editing/resubmission and service-provider publishing are not supported by the present contract, so the page explains those limits. Do not equate registration or submission with approval.
- **Failure recovery** Retry account/location reads, refresh an empty business-area list, show current application status even if the area list cannot be fetched, preserve draft fields through a status check when no application exists and reset to guest entry on an expired session. No real application was submitted during agent testing.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Browser checks used intercepted API responses at 320, 390, 768 and 1440 pixels: guest return paths, GPS/manual coordinates, review/edit, exact authenticated payload, double-submit prevention, pending/refresh/approval/rejection, failed and malformed responses, duplicate recovery, location error/empty recovery and expired-session reset. Visually reviewed desktop and phone entry layouts. Live backend/database verification remains pending.

### 2026-12-05 · Hire a tasker entry and errand-request preview

- **Public route** Replace /errands placeholder with a lazy-loaded page using the existing browse header, scoped desktop/mobile errand search, full-width CatalogueHero, shared Button, existing tasker image and marketplace footer. Do not add Hire a tasker to the browse menu's Products/Services toggle. The footer's Tasker opportunities link now opens /errands#become-tasker.
- **Discovery** Define six errand types and request validation in the shopper feature module. Reuse one ErrandTypeCard for the category grid. Query and selected type are URL-backed; a card selection scrolls/focuses the request heading. Search filters the category cards, supports clear/empty recovery and retains a usable form. Unknown types fall back to shopping. Respect reduced motion for hover and scrolling.
- **Request and review** Collect a work description, collection point when the chosen errand requires it, destination/task location, flexible or scheduled timing, optional fee budget and contact details. Reuse Kenya-time calendar/window helpers and the account-scoped saved address reader. Preserve inputs on review/edit and show wrapped request summaries. Editing a request address does not modify the address book. Signing in/out remounts the form for the new scope. Validate required/trimmed text, dates/windows, contact and positive decimal budgets.
- **Pricing and scope** Treat the optional budget as guidance for the tasker's work, distinct from purchases, transport and other expenses. No tasker availability, response time, provider identities, earnings or successful assignment is fabricated. Explain the distinction between hiring someone to transport laundry and booking the cleaner's service.
- **Separate work-opportunity path** The Become a tasker section explains the community-work intent without collecting applications or claiming registration is open. Application requirements, onboarding and assignment rules remain a team handoff.
- **Integration boundary** Request a tasker is disabled on review. No API request, assignment, payment or saved draft is created. The form states that entries remain only on this page and are lost on leave/refresh; it does not introduce another hidden draft store. Backend code and tasker/vendor portals were not changed. General errand requests need their own agreed contract rather than reusing assigned shop-order delivery endpoints.
- **Verification** Frontend build passed and lint retains the two existing portal Date warnings. Browser checks passed at 320, 390, 768 and 1440 pixels for mobile/desktop search, category URL/selection, required pickup, saved-address defaults, review/edit, whitespace validation, decimal budget, scheduled EAT timing, separate opportunity anchors, refresh boundary, dark/empty/unknown-category states, no API calls and no horizontal overflow. Visually reviewed desktop and phone entry layouts.

### 2026-12-05 · Prioritise tasker and seller entry pages

- **User-directed order** Pause the public store recommendation. Prepare /errands (Hire a tasker), then /sell (Sell on Chiro), then return to /vendors/:vendorId. Update the visible next-build queue accordingly. This change prepares scope/order; the two placeholder pages have not yet been replaced.
- **Scope and evidence** Keep task hiring distinct from Become a tasker and from the existing assigned rider-delivery API. The seller application API already exists at POST /vendors with business/contact/location fields; reuse and coordinate it instead of creating a competing implementation. Public entry pages are the immediate shopper work; provider/vendor/admin workspaces remain a separate handoff.

### 2026-12-05 · Remove the wordmark flash before the site intro

- **Cause and fix** The intro video used the full wordmark as its poster, causing a wordmark-to-logomark jump before playback. Replace that poster with chiro-intro-poster.webp, extracted directly from the video's opening frame with the centred C and kiondo. The poster and animation now begin with the same composition, followed by the existing writing/return movement and page fade. The video itself is unchanged.

### 2026-12-05 · Shared scroll reset and site/page loading screens

- **Scroll behaviour** AppExperience resets window scroll to the top on pathname changes, including browser Back/Forward and revisiting pages. Set browser scroll restoration to manual while the app is mounted. Keep query-only filters/pagination and same-page interactions under their existing page controls. Preserve explicit fragment navigation such as the footer's About Chiro link, scrolling to its target after the route is ready.
- **Initial entry** Play the existing 7.6-second chiro-logo-animation.mp4 once per document load, without looping, and fade the overlay out after playback and initial route readiness. Render a logo poster while video loads. Internal navigation does not replay the intro; refreshing/direct entry does. Reduced-motion users receive a static logo instead. Handle video errors/autoplay denial and a 12-second media watchdog so the intro cannot trap users; a genuinely pending route still waits for its module.
- **Page transitions** Show a shared spinner and destination page name, e.g. Loading Services…, for pathname navigation. A 220ms transition interval gives fast routes a brief indicator; the shared Suspense boundary holds it through slower lazy-module downloads. BrowserRouter uses its installed useTransitions=false option so pending routes expose the loading boundary immediately. Existing page-specific API loading/error states remain responsible for their data requests.
- **Rendering/accessibility** Consolidate route-level text fallbacks into one shared boundary without changing route destinations. Fade the page into view, mark it busy/inert while covered and use status announcements with an aria-hidden spinner. Respect reduced motion for spinner and fades. Use semantic theme colours and viewport-sized overlays without horizontal overflow. Update document titles with the current page name.
- **Verification** Build passed and lint retains the two existing portal Date warnings. Browser checks passed at 320 and 1440 pixels for navigation/back top reset, query position preservation, hash links, delayed lazy-module spinner visibility, initial logo playback/fade without navigation replay, reduced motion and media-error recovery. Visually reviewed the page spinner.

### 2026-12-05 · Consistent mobile wishlist access

- **Placement** Keep Wishlist in the profile dropdown for guests as well as signed-in users. Remove the duplicate wishlist link from the homepage and browse category menus. Retain the desktop heart shortcut and the existing compact shopper-flow heart. Avoid adding a fourth header action beside the full wordmark on narrow phones.
- **Destination and state** Guest Wishlist opens /wishlist without requiring sign-in; signed-in Wishlist opens /account/wishlist. Both use the shared saved-item count and preserve the Services tab when entered from service browsing. Guest and account data remain separate.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Browser checks passed on Home, Products and Services at 320 and 390 pixels for guest/signed-in profile access, saved counts, correct destinations, category-menu removal and no horizontal overflow. Visually reviewed the guest phone menu.

### 2026-12-05 · Shared profile dropdown navigation

- **Single account control** Replace separate sign-in/account/sign-out header controls with the shared AccountNavigation dropdown. Guests see Sign in and Create account, both retaining the current return path. Signed-in shoppers see My account, My orders, Service requests, Wishlist, Recently viewed, Address book, Profile & security and Sign out. Only implemented destinations are linked; Inbox and Vouchers have no screens yet.
- **Shared placement and styling** Use the existing Button and Radix dropdown primitives with semantic theme colours, 44px actions, icons, separators, a desktop first-name greeting and compact profile trigger on phones. Reuse it in browse, cart/checkout/account and seller-entry headers. Move the homepage account control beside the cart in its sticky header so account access stays visible after the utility strip scrolls away.
- **Interaction** Support keyboard opening/navigation, Escape, outside dismissal and focus return through Radix. Portal the panel above the navigation; align it to the trigger with viewport collision handling and bounded scrolling. Menu links close on selection. Signing out closes and resets the menu; the existing account guard redirects protected pages to sign-in with their return path. Avoid a second competing redirect in the dropdown. Wishlist keeps the combined saved-item count and opens its Services tab when entered from services.
- **Verification** Build passed; lint retains the two existing portal Date warnings. Browser checks covered guest/signed-in menus on homepage, Products, Services, Cart and seller entry at 320, 390, 768 and 1440 pixels. Verified keyboard opening, Escape/focus return, outside dismissal, destination links, service wishlist tab, sticky homepage access, selection dismissal and sign-out reset. Account API responses were intercepted for the signed-in checks. Visually reviewed the phone dropdown.

### 2026-12-05 · Service request access, draft management and contained conversations

- **Return path** Add Account → Service requests at /account/service-requests. The same reusable view is available at /service-requests so guests can return to their own drafts without signing in. Link it from the services catalogue and quote-request screen. Signed-in users saving a request return to the account view; guests return to the standalone view.
- **Save and finish later** Save partial text requests, record a saved timestamp, and navigate to Drafts with success feedback only after storage succeeds. A failed save leaves the form and its entries available. Keep existing v1 drafts readable without a timestamp. Continue editing restores the service-specific form; Delete asks for confirmation and removes only that account/guest's draft. One draft per service is retained. Missing services remain removable, and corrupt entries do not block valid drafts.
- **Request views** Drafts, Active requests and Bookings are URL-backed tabs. Draft lists use six-item pagination and update on same-tab mutations and cross-tab storage events. Active requests explains where sent requests, unread replies, quotes and payment-pending states will appear. Bookings explains that successful payment and availability checks are required. Neither tab fabricates live requests, provider messages or confirmed bookings.
- **Storage boundary** Drafts remain browser-local and scoped to the signed-in user or guest. Guest drafts are not silently transferred into an account. Photos are not stored and must be reattached; conversation-demo messages/quotes remain in memory and do not become active requests. Show storage-read/delete errors with recovery. Server-owned request history and cross-device draft sync remain integration work.
- **Review actions** Use Edit request, Save and finish later, and the disabled live Send quote request action. Move the conversation demo into a collapsed development-preview section rather than presenting it as a competing customer submission action.
- **Conversation layout** Give request messages a keyboard-focusable, fixed-height scroll area (18rem on phones, 24rem from small screens), wrap long text and contain overscroll. Keep the composer outside the history. Follow new activity while near the bottom; preserve the reading position when browsing older messages and offer a New messages control to jump to the latest activity.
- **Verification** Build passed and lint retains the two existing portal Date warnings. Browser checks passed for save/list/refresh/continue/delete/cancel at 320, 390, 768 and 1440 pixels; legacy and corrupt drafts; guest/account isolation; account-menu access and save return; seven-draft pagination; unavailable services; cross-tab deletion and storage-read failure. Repeated long messages stayed within the history container, followed the bottom and preserved the reading position with a New messages control. Visually reviewed the phone draft list.

### 2026-12-05 · Request conversation and structured service quotes

- **Agreed experience** Replace instant-booking language with Request a quote. The customer shares work details/photos and preferences, discusses the request with the provider, reviews an itemised written quote, then accepts and pays to confirm. Agreements made by phone must be recorded in the written quote. A starting price or accepted quote alone is not a confirmed booking.
- **Frontend implementation** Keep the existing /services/:serviceId/book entry and draft/address/photo validation. Add a conversation preview from request review, local messages, a reusable ServiceQuoteCard, sample provider quotes with version, scope, line items, transport, total, proposed appointment, turnaround, exclusions and expiry. Customers can request changes, decline or accept a version. Acceptance opens payment pending; the payment action stays disabled.
- **Preview boundaries** Sample quotes are loaded explicitly and identified as illustrative, never as a real provider response. Messages, quotes and acceptance remain in the current tab; only the existing text request draft is saved. Returning to review preserves the conversation, but editing the request resets it. Account/service changes remount the request. No requests, messages, uploads, payments or provider notifications are transmitted. Backend and provider workspace code were not changed.
- **Quote integrity** Reject expired quotes and elapsed proposed appointments when accepting. A revision requires fresh acceptance. The sample laundry quote includes a large basket, a duvet and pickup/return where selected. Other categories use a labelled illustrative scope and price, not a calculation from the advertised starting price.
- **Backend/provider handoff** Build authenticated request and message endpoints scoped to customer/provider, private reference-photo attachments, and a provider quote composer. The server owns immutable quote versions, expiry, final totals and appointment availability. Acceptance must identify the exact version and cannot authorise a superseded/expired quote. Payment initiation and verified, idempotent payment confirmation must revalidate the accepted quote and availability before creating a confirmed booking. My bookings, notifications, cancellation/refund rules and real provider turnaround remain pending integration.
- **Verification** Frontend build passed. Browser checks passed for request-to-conversation navigation, local messages, the KSh 1,600 laundry sample, revisions/fresh acceptance, decline, expiry rejection, disabled payment, back/review state preservation, edit invalidation and no API calls. Checked 320, 390, 768 and 1440 pixel layouts. Lint retains the two existing portal Date warnings.

### 2026-12-05 · Service booking-request preview

- **Route** Request booking on service details opens /services/:serviceId/book. Preserve the original catalogue context through the service/detail/booking back links. Reuse the browse header/footer, favorite control, service price and saved address reader. Unknown services show recovery navigation.
- **Form and review** Capture a supported service mode, preferred date and time window in EAT, work description, contact name/phone, optional access notes and reference photos. Home visits and pickups require a customer address; drop-off uses the provider locality and asks the provider to confirm the exact location. Review shows the entered arrangement without an invented total or confirmed appointment.
- **Dates and validation** Calculate calendar dates in Africa/Nairobi regardless of browser timezone. Reject past dates, elapsed time windows, unsupported modes, whitespace-only/short descriptions, invalid contact numbers and missing visit/pickup addresses. Revalidate time preferences when reviewing so an expired window cannot slip through after the page has been open.
- **Address snapshots** Preselect the account/guest default address when one exists, allow another saved address or one-off location, and keep edits separate from the saved address book. Do not carry saved home access instructions into a drop-off request. Review excludes the stored home address for drop-off.
- **Drafts and photos** Save partial text drafts explicitly in versioned local storage, separated by user and service. Signing out remounts the form for the guest scope. Preview up to three JPG/PNG/WebP photos of at most 5 MB each, permit removal, and release object URLs on removal/unmount. Photos remain in memory and must be reattached after reopening a draft; no public Cloudinary profile/product upload is used for booking reference photos.
- **Submission boundary** No booking endpoint exists in the current backend. Review request and Save draft work; Send request remains disabled with visible preview copy. No request is transmitted, booking reference fabricated, appointment reserved, provider notified or payment taken. Backend code was not changed.
- **Verification** Frontend build passed; lint reports only the two existing portal purity warnings. Browser checks covered Kenya-time date boundaries and expired windows, trimmed input validation, saved and one-off address handling, drop-off address privacy, photo limits/removal, review/edit, text draft restoration and no upload/API submission. Checked form layouts at 320, 390, 768 and 1440 pixels and visually reviewed mobile form and desktop review. Back links retain the catalogue filters and sort through details and booking.
- **API handoff** Agree the booking/provider identifiers, authenticated request creation, preferred date/window, service mode, contact/location snapshot, work description, notes and private reference-media attachment contract. Provider acceptance/quote, customer confirmation, cancellation and My bookings remain follow-up work before live submission.

### 2026-12-05 · Service details and favorites

- **Details route** Add /services/:serviceId with provider identity, service scope, locality, sample review summary, starting-price basis and service modes. Cards now link to this page instead of opening the initial dialog. Restore the originating catalogue filters through navigation state, support direct URLs/refresh, and provide a missing-service recovery link. Include the shared header/footer and related services from the same category.
- **Shared favorites** Extend the reusable heart control with a product/service kind. Keep existing product keys and saved IDs intact. Service IDs use separate services-prefixed storage keys under the same guest/account scope, avoiding collisions with product IDs. Cross-tab updates and storage-failure feedback continue through the shared wishlist store.
- **Wishlist access** Add Products and Services tabs with per-type counts, empty/unavailable states and separate selected-list pagination. The header/account menu show the combined saved-item count. A wishlist link followed from a services page opens the Services tab. Reuse ServiceCard for saved services, including its remove heart and details link; do not offer cart actions for services.
- **Booking boundary** Show how requesting and confirming a service will work. Request booking is explicitly disabled in this preview. The request form, provider quote/approval flow, My bookings and real appointment availability remain future steps; saving a service does not reserve it.
- **Persistence** Service favorites currently live in browser storage, with separate guest and signed-in lists. Backend favorite-service endpoints and live provider records remain pending. No backend code was changed.
- **Verification** Build and lint passed with the two existing portal warnings. Browser checks verified card/detail heart synchronization without accidental navigation, unchanged product-key data, typed wishlist tabs and combined counters, catalogue-state restoration, direct URL/refresh, pagination, missing-service recovery, cross-tab removal and storage-failure feedback. Sign-in/out account isolation was checked with intercepted authentication responses. Details and wishlist layouts passed at 320, 390, 768 and 1440 pixels; visually reviewed the service details page.

### 2026-12-05 · Find services catalogue

- **Route and layout** Replace the /services placeholder with a lazy-loaded catalogue using the shared browse header and footer. Extract CatalogueHero and CatalogueLayout so Products and Services use the same hero, responsive grid, sticky filter panel, sort control and mobile sheets. Reuse the existing filter choices, price-range slider/manual inputs and pagination components.
- **Providers and data** services.fixture.json contains 16 fictional provider/service listings across the existing laundry/dry-cleaning, electronics repair, home repairs/installation and cleaning category slugs. Interleave categories so the initial page shows all four. The typed services module owns filtering/sorting and keeps data separate from page components. Category illustrations are temporary visuals rather than photographs of fictional providers.
- **Service behaviour** Cards show service, provider business and owner, locality, sample review score, available service modes and a starting price or quote-after-assessment label. View service opens an accessible detail dialog with scope and provider details. Services do not use product stock, cart or delivery controls. No contact or booking request is simulated.
- **Filters and search** Category checkboxes and navigation subcategories compose with provider/service/locality search, review rating, home visits/drop-off/pickup and starting-price bounds. Search preserves filters on the services route. Price comparisons are advertised starting prices with units shown; quote-only providers are excluded when a budget is applied and sort after numeric prices. Query parameters preserve filters/sort/page across refreshes. Changing a filter resets pagination; empty results offer a reset to all services.
- **Pending** A live services/provider API, real provider images, booking/contact workflow, location-based nearby filtering and the final pricing contract remain unconnected. This work changes only the frontend. No commit or push was requested.
- **Verification** Frontend build and lint passed with the two existing portal purity warnings. Browser checks covered category/subcategory navigation, provider search with retained filters, starting-price inputs and validation, quote-only prices, sorting, modes/ratings, pagination and refresh, empty-state recovery, detail-dialog Escape/focus return, and mobile filter/sort sheets. Checked 320, 390, 768 and 1440 pixel layouts and a dark-theme layout. Product category filtering and pagination still work after the shared-shell refactor. Visually reviewed desktop and mobile services layouts.

### 2026-12-05 · Full handoff and main integration

- **Scope** Commit the outstanding Cloudinary backend, profile upload helper, shopper refinements, root project guide and previously local brand/design assets. Keep the real API environment file ignored. Store backend and frontend work in separate commits for review.
- **Merge** Bring origin/main into branch/frontend-a. Resolve README, API environment example and app-router conflicts by retaining the shopper routes alongside admin/vendor/tasker portals, both Cloudinary and admin-seed settings, and the root guide with archived portal handoff notes. Keep binary export attributes so PDF assets retain their original bytes across platforms.
- **Deployment** Database migrations and Cloudinary credentials remain environment setup steps. No migrations or real Cloudinary uploads were performed during the handoff.
- **Verification** Regenerated the Prisma client after merging. The combined frontend build, API build and seven media tests passed. Both lint commands passed; the imported PortalLayout and PortalShell report existing Date-during-render warnings. Browser smoke checks passed for shopper screens and all imported admin/vendor/tasker/rider routes without script errors.

### 2026-12-05 · Cloudinary media integration

- **Architecture** Add authenticated multipart POST /media/upload backed by the Cloudinary Node SDK. Credentials live only in the API environment. Uploads are unavailable with an actionable 503 when credentials are missing. Setup and endpoint contract: [API media guide](../../api/docs/media.md).
- **Ownership** Record MediaAsset owner, purpose, Cloudinary public ID, URL, resource type and metadata. Profile image updates accept the current user's uploaded profile images; unchanged legacy inline photos remain compatible. Product/store uploads require a vendor or admin. Images are limited to 5 MB; product videos to 20 MB and 120 seconds. Provider format validation backs the MIME allowlist.
- **Profile UX** Preserve the immediate local JPEG preview. On Save profile, upload the prepared photo, then submit the Cloudinary URL. If profile saving fails after an upload, retry the URL rather than uploading again. Preview accounts do not upload. Removal clears the profile URL without deleting the retained media asset.
- **Shared helper** uploadMedia accepts images for profile/store/product use and videos for products. API requests support FormData without setting Content-Type manually. Product media attachment and gallery contracts remain integration work for the product editors.
- **Database/configuration** Add the media-assets migration and three Cloudinary placeholders in api/.env.example. Generated the Prisma client; did not apply migrations, configure real credentials, upload existing fixtures or commit/push this work.
- **Verification** API/web builds and lint passed, and Prisma schema validation passed. Seven media and multipart HTTP tests passed with mocked Cloudinary/database responses and real JWT authentication. Browser checks passed for image preparation, multipart upload, errors, retry without a duplicate upload, refresh and removal using intercepted API responses. Live upload remains pending until credentials and migrations are configured.

### 2026-12-04 · Shared shopper wishlist

- **One state** A shared external store synchronizes saved product IDs across product cards, detail pages, recently viewed items, recommendations, featured carousels and wishlist screens. Reusable heart buttons expose pressed state, save/remove labels and filled icons. Respect carousel duplicate-slide tab order and keep heart controls above the product card's link overlay.
- **Persistence and identity** Versioned browser storage keys separate guests from each signed-in user. Signing in or out switches the visible list immediately; guest items are not automatically merged into an account. Storage events update other open tabs. Invalid storage starts empty, and failed writes retain changes for the visit with explicit toast feedback. A wishlist API and cross-device persistence remain pending.
- **Navigation** Desktop browse and homepage headers show a heart with the saved count beside the cart. Mobile browse menus include Wishlist to avoid crowding the search/cart/account controls. Cart, checkout and account headers expose the wishlist link; the account menu has a live saved count. Guests use /wishlist; signed-in header links target /account/wishlist. Account design previews use the current guest or account wishlist, with the screen explaining browser persistence.
- **Saved products** Wishlist rows show current catalogue images, pricing and the default buying size. Reuse the shared ProductPhoto and extracted ProductCartButton, which is also used by product cards. Keep unavailable items saved, disable out-of-stock purchases, and allow removal of products no longer found in the catalogue. Show an empty state and paginate eight saved items per page. Removing a saved item does not remove it from the cart.
- **Notifications** Reuse the pill toast for wishlist save/remove messages alongside existing cart feedback. The notification region is labelled Shopping notifications.
- **Verification** Build and lint passed. Browser checks covered card/detail synchronization, save/remove feedback, guest persistence, add to cart, out-of-stock controls, cross-tab removal, per-account lists through sign-in/out, reload and pagination. Authentication responses were mocked. Mobile menu access and layouts were checked at 320, 390, 768 and 1440 pixels, including storage-failure feedback. Visually reviewed the mobile wishlist.

### 2026-12-04 · Compact order history rows

- **Reference layout** Use two equal-width underlined status controls: Ongoing / Delivered and Cancelled. Keep the existing shared Button component for controls. Returns are not exposed because the API has no returned status.
- **Order rows** Mobile uses a compact thumbnail beside a single-line product title, order reference, quantity/subtotal, status badge and date. Each row is a link to its order details. Desktop keeps the same data with a visible View details label and more spacing. Multi-item orders retain the additional-item count and show all purchased items in details.
- **Dates and media** Use deliveredAt for a delivered date when present, otherwise label the checkout date Placed on. Live API snapshots do not include product images or selected variations; reuse the missing-photo component rather than matching unrelated fixtures. Preview orders provide sample photos and delivery dates.
- **Pagination** Retain five fulfilments per page. Changing the status group resets pagination; query parameters preserve the chosen group and page when opening and returning from details.
- **Verification** Frontend build and lint passed. Browser checks at 320, 390, 768 and 1440 pixels verified status groups, pagination/reset, keyboard access to details, returning to the selected group and refresh persistence without horizontal overflow. Visually reviewed mobile rows and removed the Button primitive's top and side borders from the status controls.

### 2026-12-04 · Mobile account menu and detail screens

- **Mobile flow** Below the desktop breakpoint, /account displays a welcome panel with optional photo, name and email followed by the full account navigation list. Selecting a section opens its content on a separate route and hides the menu. Each section has a Back to account menu link that targets the account root, including when opened directly.
- **Overview route** Added /account/overview so mobile users can select the overview from the menu. Desktop /account still displays the overview alongside the persistent sidebar. Development previews mirror these routes under /account/preview.
- **Navigation** Route changes on mobile return to the top and focus the visible screen heading. Browser history and refreshing a section retain the selected screen. Resizing to desktop restores the sidebar beside the selected section.
- **Scope** Reuse existing sections and Chiro theme tokens. The references guide the navigation pattern; inbox, vouchers and store credit are not added.
- **Verification** Frontend build and lint passed. Browser checks covered all six menu destinations at 320, 390 and 768 pixels, heading focus, back links, refreshing a section, browser Back, desktop sidebar visibility and resizing. No horizontal overflow or browser script errors were found. Visually reviewed the mobile menu.

### 2026-12-04 · Shopper account workspace

- **Layout** Shared /account/* workspace with desktop sidebar and a collapsible Account menu below desktop widths. Active links identify overview, orders, wishlist, recently viewed, address book and profile/security. Retain the sticky shopper header and footer. The account layout uses a wider container than cart and checkout.
- **Overview** Welcome panel with optional profile photo, contact summary, default delivery address and direct actions for profile, addresses and orders. Existing editable forms now live in dedicated sections. Profile saves update the overview in the same visit.
- **Orders** GET /checkout supplies authenticated, user-owned history. Render each vendor fulfilment with its checkout reference; keep store status and purchased item snapshots intact. Filter All, In progress, Delivered and Cancelled, show five orders per page, and open item and delivery details. Filter, page and selected order are URL query parameters. Handle loading, failure/retry and empty history distinctly. The API currently returns all checkouts; pagination is client-side until server pagination is available. Product photos are not in order snapshots, so live orders use the shared missing-photo treatment.
- **Preview** /account/preview and its subpages remain development-only access, with sample orders explicitly identified. Preview profile changes stay in memory; preview addresses retain their separate browser storage key. No sample orders are used for signed-in shoppers.
- **Pending** Wishlist persistence and password changes are not implemented. Their sections explain availability. Address records are still scoped browser storage. Live database verification and the pending phone/photo migrations remain outstanding.
- **Verification** Frontend build and lint passed. Browser checks exercised authenticated history with mocked checkout responses, status filters, pagination, details, errors/retry and empty history. All six sections were checked at 320, 390, 768 and 1440 pixels. Fixed the mobile grid's minimum width and truncated the menu label to prevent horizontal overflow. Visually reviewed the desktop overview.

### 2026-12-04 · Optional shopper profile photo

- **Profile form** Optional JPG, PNG or WebP picker (up to 5 MB) with immediate circular preview, replacement and removal. Save profile persists the chosen photo alongside contact details. A shopper can save without a photo.
- **Storage** Convert photos in the browser to a JPEG with a longest edge of 384 pixels and a data URL no longer than 90,000 characters, keeping requests within the existing JSON body limit. The guarded profile endpoint validates the format and length and stores the nullable photoUrl on User. This small MVP avatar approach can later move to object storage.
- **Database** Apply api/prisma/migrations/20261204130000_add_profile_photo along with the pending phone migration before using live profile persistence. Neither migration was applied to the connected database during this work.
- **Verification** Frontend and API builds passed. Browser verification uses a mock profile API; live database persistence remains pending.

### 2026-12-04 · Shopper profile and address book

- **Account page** /account requires a session and returns signed-out shoppers to Sign in. Load /auth/me and stored location options, edit name, optional phone and neighbourhood, and save through guarded PATCH /auth/me. Email is read-only. Profile changes update the session's display name.
- **Design access** Open /account/preview on the Vite development server to review the account forms without sign-in. The preview uses sample profile details and a separate address storage key. The preview route is registered only during development.
- **Database** Added nullable User.phone and a migration at api/prisma/migrations/20261204120000_add_profile_phone. Apply the migration in the API environment before using the phone field. The agent generated the Prisma client without changing the connected database.
- **Address book** Add, edit, confirm removal and choose a default. If the default is deleted, the first remaining address becomes the default. Signed-in accounts use separate browser storage keys, while guests keep their previous preview addresses. Checkout reloads the appropriate address book when the account changes.
- **Onboarding** New registrations without a return destination open My account. Registrations started during checkout retain their return destination.
- **Verification** Frontend and API builds and lint passed. Browser checks used intercepted API responses for profile updates, address management, checkout defaults, account isolation and responsive layouts. A mock-database service check covered profile validation, user identity and invalid locations.
- **Pending** Apply the migration and verify the profile API against the shared database. Address persistence still needs user-owned backend records and endpoints.

### 2026-12-04 · Centred logo animation loop

- **Sequence** Hold the standalone C and kiondo in the centre, slide left, morph the kiondo into the writing dot, draw the wordmark, return the dot to the basket, then fade the lettering before sliding the mark back to centre.
- **Timing** The 7.6 second loop has matching opening and closing poses. Export at 1920 × 1080, 30 fps. The sign-in panel uses the updated public MP4.
- **Source** docs/design/chiro-logo-animation.html contains the editable vector artwork and timing, including a deterministic seek function for rendering frames.

### 2026-12-04 · Sign in and account creation

- **Design** Use a responsive split layout with the existing neighbourhood vendor photo, Chiro logo, green overlay and cream form panel. Stack the form below the introduction on phones. Registration fields use a single column. Both panels have a shared desktop minimum height. Sign in reuses the existing Chiro logo animation with muted autoplay and continuous looping.
- **Authentication** Connect /sign-in and /sign-up to the existing login and register endpoints. Create accounts with name, email and password. Location is optional in the API for existing callers and will be configured in the user profile. Keep the session in memory and sessionStorage, support sign out, and preserve safe internal return paths.
- **API access** Use the Vite /api proxy for the local API on port 1510. Deployments can use VITE_API_BASE_URL with the appropriate same-origin route or backend CORS setup.
- **Verification** Frontend and backend build and lint passed. Browser checks intercepted API responses to exercise errors, successful login, registration, session persistence and sign out. Live database-backed authentication remains unverified. The backend Jest command fails while loading Nest ESM modules before any tests run.
- **Pending** Password recovery, external-provider authentication, and user-owned saved-address APIs remain separate work. The current address book is a browser preview.

### 2026-12-04 · Saved address preview

- **Checkout** Preselect the default saved address. Let shoppers choose another, add an address for one order, optionally save it, or make it the default. The first saved address becomes the default.
- **Storage** The preview address book is stored in this browser. Replace it with user-owned API records when sign-in and account creation are connected. Account setup will save the first address through that shared contract.
- **Order snapshot** Review the selected recipient, phone, address and instructions as a copy for this checkout. The live API must preserve the submitted address on the order and support recipient and instructions fields.

### 2026-12-04 · Checkout preview

- **Flow** Proceed to checkout opens /checkout. Collect delivery phone, address and optional instructions, then review those details with items grouped by shop. Reuse cart selections and calculated prices.
- **Validation** Require phone and address, enforce the API field lengths, and flag stock conflicts with a link back to the editable cart. Keep the cart intact during review.
- **Handoff** The merged API accepts deliveryAddress and deliveryPhone. Optional instructions still need a backend field. Fees, coverage, pickup availability and payment methods need confirmed contracts. The Place order action stays unavailable until sign-in and the live cart are connected.

### 2026-12-04 · Cart preview

- **Shopper flow** Add a selected product size and quantity from the product page. Support editing, removal, a calculated subtotal, and an empty state. Keep the cart in local storage so it survives a refresh.
- **Cart feedback** Confirm each successful add or increase in saved quantity with a pill toast reading Product added to cart. The navigation badge counts units and updates after adding, editing, or removing items.
- **Card cart actions** Product cards add one unit of the displayed size using the shared cart. Show the first size and its price for listings with options, and stop further additions at the stock or seller limit. Use the global toast and cart count for feedback.
- **Catalogue availability** Exclude sold-out products from catalogue results before sorting and pagination. Products with size options remain discoverable while at least one size is available.
- **Persistent navigation** Keep the browse and cart headers at the top during scrolling. Browse pages offer category access, search and the cart badge. The cart header offers Shop products and the live cart badge. The desktop summary sits below the sticky header. A shared pill toast confirms both successful adds and line removals, including removal by reducing a product quantity to zero.
- **Already in the cart** Add to cart adds one of the selected size. The button area then becomes compact plus and minus controls with an items-added count, editing that saved line directly. Reducing to zero removes the line. Switching sizes shows the separate line for the new selection and keeps existing sizes in the cart.
- **Cart layout** Show one list with aligned product, quantity, total and remove columns from tablet widths. Show vendor fulfilment details at checkout when shoppers choose delivery or pickup. The order summary sticks beside the list on desktop and stops at the bottom of the cart area. On smaller screens, the bottom summary keeps the subtotal and checkout action visible, with an expandable item and delivery breakdown.
- **Recently viewed** Show up to four products from browsing history in a full-width row below the cart and summary. Link to the full history and hide the section until the shopper has opened a product.
- **Cart footer** Reuse the shared marketplace footer below the cart and browsing history. Keep it outside the cart container so the mobile summary clears the footer.
- **Stock preview** Merge repeat adds for the same size. Keep different sizes on separate lines. Check shared gram or millilitre limits across loose sizes, and use each pack's own stock limit for packaged goods.
- **API handoff** The merged Cart API accepts a numeric product ID and quantity, with one line per product. The preview catalogue uses sample listings and separate size IDs. Confirm the live catalogue, size-aware payload and line identity, and shopper session before wiring live checkout.

### 2026-12-04 · Product detail preview

- **Layout** Use the shared browse header and footer. Place the product photo beside the buying details on desktop and above them on phones. Reuse the catalogue image crops and KSh price styling.
- **Media** Reserve a thumbnail rail for up to six ordered images or videos. Use the existing product image as the fallback and show one thumbnail until the catalogue supplies extra media. Videos have player controls and can supply a poster and captions.
- **Navigation** Record viewed products in Recent Finds. Keep the listing query, filters, sort and page available through Back to results. Use the selected product's category for breadcrumb links.
- **Product information** Open Description by default, with Reviews and Store profile alongside it. Display sample rating summaries and the known seller details. The quantity control recalculates the preview subtotal. Enable Add to cart when the cart API is connected.
- **Quantity handoff** Clamp the editable quantity to the lower of the available stock and the vendor's limit. The control enforces this ceiling without a separate label. Preview listings with neither value allow one item. Expose `availableQuantity` and an optional positive `maxPerOrder` in the product response. Cart add and update should validate the total product quantity across the cart, and checkout should recheck that quantity and stock before confirming the order.
- **Selling units** Show the seller's options in a Size row above the whole-number Quantity control. Loose weights and volumes use integer grams or millilitres for stock, size options and limits. The page derives each size's price from the per-kg or per-litre rate. Pack variants use separate IDs, prices, and whole-pack stock.
- **Cart handoff** Submit the selected measure size in grams or millilitres or the selected pack ID, together with the count. The API should validate the selection, reprice it, and check shared stock and seller limits across measured sizes. The preview calculates the subtotal locally.
- **Inventory walkthrough** Open the first Shop page to find Loose rice for weight, Drinking water by the litre for refills, Packed rice for bag sizes with sale prices, and Bottled water multipack for bottle-size and count combinations. Countertop blender has five photos and a silent video in the thumbnail rail. Mixed produce box shows a fully sold-out product.
- **Reviews preview** Use the average rating and five-star breakdown above the review list. Support newest-first sorting and text, photo and star filters. Show five reviews per page and reset to the first page after a filter or sort change. Packed rice, Loose rice, Bottled water multipack, Seasonal fruit basket and Countertop blender have fictional reviews showing rating-only entries, written feedback, optional photos and purchased sizes. Other products retain their existing rating summary or an empty state until detailed review data is available.
- **Description preview** Show the overview and highlights alongside a Product details panel on large screens, and stack them on smaller screens. The buying unit follows the selected size. Sample descriptions cover rice, drinking water, a fruit basket and the blender.
- **Store profile preview** Show seller identity, sample approval status, business description and available visit or pickup details. Reuse the catalogue cards for up to four other in-stock listings from the same store and keep catalogue navigation state. The public storefront and vendor ID connection are tracked separately.
- **Store owner introduction** Meet the owner sits directly below the shop header. Use a close-up photo provided by the owner, their public name, and a first-person introduction about what shoppers can expect at the shop. The Corner Grocer fixture uses fictional profile copy and crops the same person shown in the sample storefront photo.
- **Product recommendations** You may also like sits below the detail tabs. Show up to four in-stock matches in the current subcategory. Use the broader category only if there are no subcategory matches. Prioritise other shops within the matching group and point Browse similar products to the same catalogue filter. Four recommendations form a two-by-two grid at tablet widths.
- **Continue shopping** Add two rows of in-stock listings below recommendations, with two columns on phones, three on tablets, and four on desktop. Start with a mix of categories. Exclude the current product and any listings already shown under You may also like.

### 2026-12-03 · Shop footer

- **Layout** Reuse the homepage footer below the Shop catalogue. The mobile filter and sort bar sticks within the catalogue and scrolls away as shoppers enter the footer.
- **Links** Guide links from the Shop footer open their sections on the homepage. Back to top scrolls within the current page.

### 2026-12-03 · Shop pagination

- **Behaviour** Filter and sort the sample catalogue before showing 12 results per page. Keep the page in the URL with the other catalogue settings. Return to the first page when search, filter, or sort settings change.
- **Navigation** Use the shared shadcn pagination component. Return shoppers to the results heading when they select a page, and leave room for mobile's floating filter and sort bar.

### 2026-12-03 · Browse header alignment and mobile search

- **Navigation** Attach the Products and Services browse menu to the bottom of the header. Span the viewport with its surface and align the menu contents to the header gutters.
- **Search** Reuse the homepage search modal on browse pages below `sm`. Put the trigger immediately before Cart and send searches to the current product, service, or errand route.

### 2026-12-03 · Shop filters and sorting

- **Controls** Use the shadcn Checkbox for categories, review rating bands, and promotions, the two-thumb Slider for KSh budgets, and Select for desktop sorting.
- **Mobile** Keep Filters and Sort by in a floating bottom bar below `lg`. Each opens a separate modal sheet above the catalogue, without shifting the product grid. Leave space below the last product row for the bar.
- **Refinement** Let shoppers collapse Categories, Review rating, and Promotions with selections intact. Pair the slider with minimum and maximum KSh fields and show the rating bands as stars with text labels for assistive technology.
- **Sidebar** Open Categories and show Price range on load. Start Review rating and Promotions collapsed. Keep the sidebar sticky at the `lg` breakpoint and above, with the scrollbar hidden while tall filter groups remain scrollable.
- **Behaviour** Match any selected option within a filter group and apply all groups together. Keep filters and sort order in the URL and preserve them when searching from the listing.
- **Sample data** New and Best seller use explicit sample flags. Newest first orders products with sample dates before undated listings. On sale uses a previous price higher than the current price.

### 2026-12-03 · Shop page hero

- **Design** Place a full-width market photograph directly below the browse header on `/products`. Render the centred Shop heading as text above the photograph. Keep the hero shorter and crop towards the produce on phones.
- **Asset** Generate a text-free market scene for the Shop banner and export it as WebP. Keep the catalogue results inside the shared content width.

### 2026-12-03 · Mobile homepage navigation

- **Design** Below the `sm` breakpoint, use one main header row with the browse hamburger and Chiro wordmark on the left and search and cart icons on the right.
- **Behaviour** Place Shop products, Find services, Hire a tasker, and Sell on Chiro above the product categories. The homepage quick links replace the Products and Services toggle and View all link in this menu. Open product search in a modal and close it after submission.
- **Spacing** Align the quick-link grid and category list to the same side insets and keep a compact gap between them.

### 2026-12-03 · Marketplace footer

- **Design** Use the dark footer from the homepage reference, with the reversed wordmark, Explore, Work with Chiro, Help & support, and a Back to top link.
- **Content** Route to the existing marketplace pages and guide sections. Mark M-Pesa as planned. Show the social channels and policies as pending until official destinations are confirmed.
- **Footer icons** List M-Pesa, Airtel Money, Visa, Mastercard and payment on delivery as planned. Show Instagram, Facebook, X, TikTok, YouTube and LinkedIn as non-interactive icons until profile URLs are confirmed. Logo sources are [Tuma’s Airtel Money asset](https://tuma.co.ke/logos/airtel_money.png), [Visa on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Visa_2021.svg), [Mastercard on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mastercard_2019_logo.svg) and [Simple Icons](https://simpleicons.org/) for the social marks.

### 2026-12-03 · Homepage introduction above the footer

- **Decision** After the errands and vendor callouts, add a long-form marketplace guide covering Chiro's community-first mission, product categories, services and errands, nearby search, multi-vendor orders, delivery, vendor onboarding and common questions. Describe the intended workflows and identify what is currently available in the preview.
- **Design** On extra-large screens, centre the standalone Chiro kiondo mark in a wide column to the right of the guide heading and introductory paragraphs. Use the cream brand surface behind the mark in dark mode.
- **Responsive layout** Keep the introduction visible through `lg` and put the rest of the guide behind a centred Read more button. Fade the end of the introduction while collapsed. Footer links and direct URLs to sections inside the guide reveal their target. Show the full guide at `xl` and above.

### 2026-12-03 · Errand and vendor calls to action

- **Design** Place the two callouts after Featured Products. Reuse the tasker and vendor cutouts from the homepage PDF, one shared callout component, and the shared Button.
- **Routing** Explore errands opens `/errands`. How to sell on Chiro opens `/sell`. The seller callout also replaces the temporary mobile seller link.

### 2026-12-03 · Featured category carousels

- **Design** Reuse ProductCard and Button inside a category carousel. Show four cards at a time from the tablet breakpoint and two on phones.
- **Motion** Advance one product every 30 seconds. Follow the last product with the first so the visible row continues through the loop one card at a time. Pause on hover or keyboard focus. Disable autoplay when reduced motion is on.
- **Controls** Use native Previous and Next buttons positioned over the edges so the product row can use the full width. Each button stays translucent until it is hovered or focused.
- **Data** Groceries & Produce, Household Essentials, and Water & Drinks are demo categories with ten sample products each. Grocery photos are reused. Household and drink cards use an AI-generated category photo sheet. The backend still needs to supply the real ranking and listings.

### 2026-12-03 · Homepage category banners

- **Design** Place Groceries & Produce and Electronics & Appliances below Recent Finds. Reuse the banana plant and blender cutouts from the homepage PDF and use the same CategoryBanner and Button components for both.
- **Routing** Both banners use the same category slugs as the browse menu. The electronics destination includes a sample blender until catalogue data is connected.

### 2026-12-03 · Shared shopper buttons

- **Decision** Use the shared shadcn Button for the hero CTA, Recent Finds action, and product cart control. Use variants for common colours and tap targets, and preserve link semantics for navigation.

### 2026-12-03 · Your Recent Finds

- **Decision** Use one ProductCard component in the homepage history and the product catalogue. Keep product identity, price, vendor, locality, availability, and imagery in the card's data.
- **History** Store up to 12 visited product IDs in the browser. Show the latest four entries on the homepage. Before someone opens a product, label the fallback cards as sample products.
- **Design** Use inset rounded photos, compact rating and price rows, and a dark See all pill. See all opens the catalogue for sample products and the full history once a product has been viewed. Ratings and previous prices are sample values. The cart control is disabled until the cart is wired.
- **Backend handoff** The catalogue and minimal product detail pages use sample listings while the product API is pending. Use API-backed IDs and product details when the catalogue connects.

### 2026-12-03 · Sticky homepage navigation

- **Decision** Let the shopping helpline and utility links scroll away. Keep the homepage logo, search, cart, and marketplace links at the top as the page scrolls.
- **Interaction** Keep the categories overlay above the homepage content at any scroll position. Give the skip link room to land below the sticky header.

### 2026-12-03 · Background hero and stable category overlay

- **Layout** The homepage hero occupies the same width whether categories are open or closed. The category list and previews open as an overlay.
- **Design** Use the vendor photo as the hero background. On desktop, the curved inset gives the three marketplace cards a place along the lower edge. On smaller screens, the cards follow the hero in the regular page flow.
- **Frame** Clip the desktop photo and its tint to a single curved outline. Align the rise beside the first card and join its two curves with a continuous tangent. The mobile photo uses a rounded rectangular frame.

### 2026-12-03 · Homepage landing section

- **Design** Use the vendor photo from the homepage design PDF. Keep the heading and primary action on the left of the photograph on desktop. Stack the copy and image on smaller screens.
- **Navigation** Show the product category rail by default alongside the desktop hero. Clicking outside closes the active category preview and leaves the rail available. On phones, the categories remain behind the Browse categories control.
- **Links** The three homepage cards lead to Products, Services, and Errands. The catalogue and destination body work remains in the build plan.

### 2026-12-03 · Homepage utility icons

- **Decision** Place the circle-user icon to the right of **Sign in** and the handbag to the right of **My orders**. Keep both link labels visible. Leave **Shopping helpline** as a label until the phone number is confirmed.
- **Verification** Checked the order and visibility of both icons at 320, 390, and 1440 px.

### 2026-12-03 · Errands browse layout

- **Decision** Give **Hire a tasker** the same header and content layout as Products and Services. Keep the entry point on the homepage and omit it from the shared browse menu, which offers only Products and Services.
- **Routing** The header search keeps errand queries on `/errands`. Errand results will be implemented with the page.

### 2026-12-03 · Category data fixture

- **Decision** Load the homepage and browse menu from [one JSON fixture](../src/features/browse/categories.fixture.json). It groups products and services, with a label, slug, and nested subcategories for each category. Descriptions and images are optional.
- **Navigation** Both menus now use the same category list and preview. The homepage opens all product subcategories. The browse menu restores a valid category and subcategory from the current URL.
- **Images** Grocery previews reuse the existing WebP. Its four crops use `image.spritePosition`. Standalone images can use `image.url` alone. A category without a photo uses its available text.
- **Backend handoff** Confirm backend category identifiers, slugs, sort order, and image fields before wiring the endpoint. Map the server response to the same frontend types and preserve category and subcategory query parameters.

### 2026-12-03 · Browse menu and full wordmark

- **Decision** Use the full Chiro wordmark as the home link in destination headers. Products and Services are selected inside the browse menu beside that link.
- **Layout** Keep the menu, wordmark, scoped search, and cart on one row, including on phones. Scale the full wordmark down for compact widths.
- **Layout** The open browse menu spans the viewport below the header. Keep Products and Services at the top and use the homepage category styling. On desktop the subcategories appear alongside the category list. On phones they expand inline.
- **Layout and motion** Reuse the homepage's category preview card and grocery imagery in the browse menu. The Products and Services highlight slides between selections and switches instantly when reduced motion is enabled. Categories without photos can show a text preview.
- **Visual refinement** Align the navigation card with the homepage content width. Use one outer border, a single desktop column divider, and an outlined toggle track with a raised sage selection.
- **Interaction** Choosing Products or Services switches the menu's category list. Expanding a category reveals its subcategories. Selecting a destination closes the menu and includes the selected filters in the URL.
- **Follow-up** Review the initial product and service taxonomy with the team. Category and subcategory slugs use provisional values until the catalogue APIs are connected.

### 2026-12-03 · Homepage and destination headers

- **Decision** Keep the full marketplace header on the homepage. On phones, show **Shop**, **Services**, and **Errands** beneath the category control. The homepage business card provides access to **Sell on Chiro** on small screens.
- **Decision** Products and Services share a browse header with two tabs and search scoped to the active area. Errands and Sell on Chiro use compact flow headers with actions suited to each area.
- **Follow-up** Replace the placeholder page bodies when catalogue, services, errands and vendor application screens are designed.

### 2026-12-03 · Category previews and shopping helpline

- **Decision** Keep **Sign in** in the top-right corner. Put **Shopping helpline** in the same utility bar and add its number when it is confirmed.
- **Interaction** Browse categories closes on outside clicks or Escape. On desktop, Groceries & Produce opens a side panel and hovering or focusing a subcategory changes the preview. On phones, tap the grocery category to show the subcategory links.
- **Layout** The side panel is one card. The subcategory list takes the left third, and the preview uses the remaining two thirds with the photo on the left and the title and description on the right.
- **Routing** Fruits, Vegetables and Pantry staples add a provisional `subcategory` filter to the catalogue URL. The catalogue will apply the filters once its data layer is ready.

### 2026-12-03 · Homepage layout and first navigation pass

- **Decision** The homepage owns its layout from the supplied design reference. The navigation is a shared component. Catalogue and product detail layouts will be designed as those pages are built.
- **Routing** Search and categories use the catalogue URL with `q` and `category` parameters. Category slugs are provisional until the catalogue contract is agreed.
- **Follow-up** Build the homepage-specific category sidebar and content, add location with discovery, and replace the navigation destination placeholders as each page is implemented.

### 2026-12-03 · Frontend folder structure

- **Decision** Keep one React app under `web/`. Group pages by shopper, vendor, rider, admin, and auth. Use layouts for role-specific navigation and keep reusable logic in `features/` or `lib/`.
- **Why** Both frontend owners can build their own pages while sharing the theme, UI components, session, and API client.
- **Handoff** Frontend A owns shopper and auth pages. Frontend B owns the vendor, rider, and admin pages. The public vendor storefront belongs with shopper pages, and the vendor application belongs with vendor pages.

## Entry template

Copy this template into **Entries** and fill in the fields that apply.

```markdown
### YYYY-MM-DD · Short title

- **Area** Page, route, or component affected
- **Related work** Issue or PR link
- **Context** What we needed to decide or what failed
- **Error and reproduction** Error message and steps to reproduce
- **Decision or fix** What we chose or changed and why
- **Verification** How we checked that it works
- **Follow-up** What remains open or needs a team decision
```
