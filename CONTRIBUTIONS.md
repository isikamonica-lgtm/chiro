Chiro Marketplace Application – Team Contributions

1. Project Overview
   Chiro is a local-first, multi-vendor marketplace designed to connect customers with nearby shops and support local product discovery, services and delivery.

The application is organised around four main user roles:

- Consumer – browses products and services and places orders.
- Vendor – manages a shop and its products and fulfils orders.
- Rider/Tasker – handles assigned deliveries and delivery tasks.
- Administrator – manages marketplace operations, users, vendors and orders.
  This document records the contributions described in the team's individual contribution statements and development log. It distinguishes implementation, frontend-to-backend integration, testing, code review and work that remains a preview or handoff.

2. Team Members and Responsibilities
   Contributor GitHub username Workstream Primary responsibility
   Steve StevetheRebel Frontend A Shopper-facing frontend and authentication experience
   Nyanchama Obara Not provided in the source material Frontend B Admin, Vendor and Tasker portals
   Vincent Odhiambo vinogola Backend A Core backend, authentication, vendor management and product APIs
   Austine Austine33 Backend B Cart, checkout, orders and delivery APIs
   Monica Isika isikamonica-lgtm Integration, review, deployment and project presentation support Cross-team integration, pull-request reviews, deployment coordination, presentation preparation and PLP submission form assistance

The four named workstreams above are the project's frontend and backend ownership areas. Monica's documented work is listed separately as cross-team development and integration support; it is not presented as a replacement for either frontend ownership role. 3. Frontend Contributions
3.1 Steve (StevetheRebel) – Frontend A
Primary responsibility: Shopper-facing frontend development and authentication experience.

The frontend build log records the following shopper-facing areas and implementation work under the Frontend A ownership area:

Homepage and navigation

- Developed the shopper homepage and marketplace navigation.
- Implemented shared browse navigation, category previews, responsive menus and marketplace footer elements.
- Added shared page-loading, route-transition and scroll behaviour.
- Refined account and profile navigation for desktop and mobile layouts.
  Product discovery and shopping
- Built the product catalogue experience, including search, category and price filters, sorting and pagination.
- Integrated the public product search API and nearby product discovery using the shopper's selected browsing area.
- Added product detail views, recently viewed products and public store-page previews.
- Implemented wishlist behaviour and account/guest separation for saved items.
- Built the cart experience and integrated the live cart endpoints:
  - GET /cart
  - POST /cart/items
  - PATCH /cart/items/:id
  - DELETE /cart/items/:id
- Connected cart quantities and totals to server responses, with handling for stock limits, failed requests and account/session changes.
- Kept demo cart data separate from authenticated live-cart records.
  Services, taskers and vendor entry
- Built the services catalogue and service detail previews.
- Added service booking-request, conversation and quotation preview flows.
- Built the Hire a Tasker/errand-request entry experience.
- Built the Sell on Chiro vendor application entry and application-status experience.
- Reused shared catalogue, card, navigation and UI components across shopper pages.
  Authentication and account experience
- Integrated shopper sign-in, registration and session handling with the existing authentication API.
- Built shopper account pages, profile and address-book interfaces, and order-history views.
- Added account-aware navigation and protected account routes.
  Testing and verification recorded in the build log
- Ran frontend production builds during the recorded development work.
- Performed browser checks at phone, tablet and desktop viewport widths, including 320, 390, 768 and 1440 pixels for several features.
- Checked responsive layouts, route navigation, filtering, cart persistence, stock handling, session isolation, loading and error recovery.
- The build log records two existing portal Date-purity lint warnings and a Vite main-bundle-size warning in relevant entries.
  Integration boundaries and outstanding work
- The live cart was connected, but signed-in checkout was explicitly unavailable in the cart-only step.
- Checkout and payment integration still require agreement on delivery fees and payment handling.
- Service requests, provider messaging, quote management and payments need backend APIs.
- General errand requests need an agreed API and assignment workflow; the existing shop-order delivery endpoints are not a substitute.
- Public vendor storefronts need an agreed public approved-vendor and product API.
- Wishlist persistence and user-owned address-book records need backend support.
- Tasker profiles and service listings described as samples/previews must not be presented as verified live provider records.
- The build log states that the cart work described in its 2026-12-05 entry had not been committed or pushed at that point.
  Attribution note: The build log defines Frontend A as the owner of shopper and authentication pages. The summary above records that workstream and its documented implementation boundaries; individual commit authorship should be verified from Git history where required.
  3.2 Nyanchama Obara – Frontend B
  Primary responsibility: Admin, Vendor and Tasker portal development and backend integration.

Admin Portal

- Developed and integrated the Admin Portal interface.
- Implemented administrative dashboard components.
- Connected the portal to existing administrative API endpoints.
- Supported role-restricted access to administrative functionality.
  Vendor Portal
- Developed and integrated Vendor Portal components.
- Implemented vendor dashboard functionality.
- Connected the portal to existing vendor API endpoints.
- Supported vendor-specific navigation and access restrictions.
  Tasker Portal (formerly Rider Portal)
- Developed the Tasker dashboard.
- Integrated existing delivery API endpoints.
- Added displays for assigned and available delivery tasks.
- Integrated task acceptance functionality through the backend API.
- Supported delivery status updates, including pickup and completion.
- Added delivery history and task-statistics displays.
  Authentication and role-based access
- Created a reusable PortalGuard component in web/src/App.tsx.
- Integrated the existing useSession() authentication hook.
- Restricted portal access to authenticated users.
- Applied frontend role restrictions:
  - ADMIN – Admin Portal.
  - VENDOR – Vendor Portal.
  - RIDER – Tasker Portal.
- Redirected unauthenticated users to the sign-in page.
- Redirected authenticated users without the required role to the marketplace.
- Updated PortalShell.tsx to support sign-out functionality.
- Reused the existing session implementation in web/src/features/auth/session.ts rather than creating a separate authentication system.
  Backend integration boundary
- Used the existing apiRequest() utility for authenticated API communication.
- Consumed existing rider-delivery, vendor-order and administrative-order functionality.
- The contribution statement explicitly says this frontend work did not modify backend controllers, services, Prisma schemas, migrations or database records.
  Testing and verification
- Installed frontend dependencies.
- Ran npm run build and confirmed successful production compilation.
- Tested protected portal routes while signed out and confirmed redirection to sign-in.
- The contribution statement identifies further testing still needed for valid role-specific accounts, complete delivery workflows, logout/login behaviour and shared-database integration.
  Outstanding work
- Complete end-to-end testing of all three portals.
- Verify frontend restrictions against backend authorization.
- Test with dedicated Rider/Tasker accounts.
- Complete delivery earnings and payment integration.
- Connect dashboard statistics to live backend data.

4. Backend Contributions
   4.1 Vincent Odhiambo (vinogola) – Backend A
   Primary responsibility: Core backend infrastructure, authentication, vendor management and product APIs.

Work delivered

- Set up NestJS and Prisma.
- Created the initial database schema and migration.
- Implemented user registration, login, current-user functionality and role checks.
- Implemented vendor applications and approval/rejection workflows.
- Implemented user suspension functionality.
- Developed vendor product listings.
- Implemented public product search and nearby-shop discovery, prioritising shops within approximately 3 km.
- Worked on the public product detail endpoint.
  Pull requests and status
  PR Contribution Status recorded in the source
  #12 NestJS and Prisma setup, initial schema and migration Merged
  #16 Registration, login, current user and role checks Merged
  #25 Vendor applications and approval, categories and user suspension Merged
  #27 Vendor product listings Merged
  #32 Public product search and nearby shops Merged
  #37 Public product detail endpoint Open

Rules and technical decisions

- Defined the role checks controlling access to protected functionality.
- Defined when an administrator can approve or reject a vendor.
- Defined which vendor may change which product.
- Defined which products are visible to the public.
  AI-assisted development
- Vincent reported using Claude Code to scaffold and write much of the code and tests.
- He defined or decided the business and authorization rules and opened the pull requests.
- He reported that Claude Code ran most build and test checks.
  Reviews given
- PR #14 – Frontend scaffold.
- PR #20 – Cart API.
  Outstanding work
- Monthly product performance report for vendors (Issue #6).
- PR #37 was recorded as open in Vincent's contribution note; its current status should be checked before submission.
  4.2 Austine (Austine33) – Backend B
  Primary responsibility: Cart, checkout, orders and delivery APIs.

Database and order models

- Designed the order-side database models: Cart, CartItem, Checkout, Order, OrderItem and OrderStatus.
- Added the nullable Order.deliveredAt field at Vincent's request to support monthly vendor reporting.
- Added the required relation lines to the shared models and left the existing hand-edited initial migration unchanged.
- Ensured order items retain product name, price and selling-unit snapshots at purchase time.
  Cart API – Issue #13
- Implemented cart viewing, adding, changing and removing items.
- Grouped cart items by vendor and returned vendor subtotals and a grand total.
- Used the authenticated buyer identity rather than accepting a buyer identity from the request body.
- Restricted cart-item lookups to the owning buyer.
- Checked product visibility, vendor approval and available stock when adding items.
- Kept stock reservation out of the cart; the final stock check occurs at checkout.
  Checkout and stock protection – Issue #4
- Implemented POST /checkout.
- Created one checkout with a separate order for each vendor.
- Used a single database transaction for checkout.
- Used a conditional stock update to prevent two buyers from purchasing the same last item.
- Rejected an insufficient-stock checkout with HTTP 409 and rolled back the complete transaction.
- Emptied the cart only after successful checkout.
- Allowed buyers to view their own checkouts and vendor-order progress.
  Admin orders and delivery – Issue #5
- Implemented admin order listing and filtering, including orders without an assigned rider.
- Allowed administrators to list active riders and assign a rider to a vendor order.
- Allowed vendors to list their own orders and mark them READY.
- Allowed assigned riders to view their deliveries and progress them through PICKED_UP and DELIVERED.
- Enforced the sequence PENDING → READY → PICKED_UP → DELIVERED.
- Returned conflict responses for invalid status transitions and prevented unassigned riders from accessing a delivery.
- Populated deliveredAt when an order was marked delivered.
  Tasker self-accept
- Added GET /rider/deliveries/available to list available deliveries without exposing buyer details.
- Added POST /rider/deliveries/:id/accept for the logged-in tasker to accept a delivery.
- Prevented two taskers from accepting the same delivery and limited a tasker to one active delivery at a time.
- Retained the existing RIDER role and /rider/... routes; “tasker” is the screen label.
  Selling unit and image
- Added product selling-unit and image information to cart items.
- Copied the selling unit to order items so historical orders retain the purchase unit.
- Agreed the buying-unit approach with the team: quantities are whole numbers of the product's selling unit, and stock is counted in the same unit.
  Pull requests and related work recorded
- PR #20 – Cart API and Order.deliveredAt.
- PR #21 – Checkout with multi-vendor orders and stock protection.
- Admin orders and delivery PR – PR number not specified in the contribution note.
- PR #35 – Tasker self-accept.
- A later PR added selling-unit and image information to cart and order items; PR number not specified in the contribution note.
  Testing
- Manually tested the main flows and failure cases with curl against a local database using test accounts for each role.
- Checked cart grouping, stock validation and buyer ownership restrictions.
- Tested competing checkouts for the same last item and verified transaction rollback.
- Tested rider assignment, delivery status rules, unassigned-rider access and deliveredAt.
- Tested simultaneous tasker acceptance and the one-active-delivery restriction.
- Tested selling-unit and image display.
- The contribution note explicitly states that automated tests were not written for these endpoints.
  Outstanding improvements
- Automated tests for checkout and delivery status rules.
- Order cancellation and stock restoration.
- Delivery fee and payment handling.
- A live process for creating tasker accounts.
- A more location-aware available-deliveries list.

5. Monica Isika (isikamonica-lgtm) – Integration, Reviews, Deployment and Presentation Support
   Primary responsibility: Cross-team integration, pull-request reviews, deployment support, project presentation preparation and Power Learn Project (PLP) submission form assistance.

Monica's contributions are recorded separately from the four primary frontend/backend ownership workstreams. She supported integration across the team's work, reviewed pull requests, assisted with deployment, helped prepare the project presentation and supported completion of the Power Learn Project (PLP) submission form.

Development environment and database support

- Created and pushed the develop integration branch.
- Configured the backend to connect to the team's Neon development database.
- Applied four pending Prisma migrations successfully to the development database.
- Generated Prisma Client.
- Ran npx tsc --noEmit, which completed without TypeScript errors.
- Helped coordinate shared development database access with teammates.
- Kept database credentials and passwords out of the contribution documentation.
  Pull-request reviews
- PR #30 – Service quote requests and shopper navigation: Reviewed frontend improvements and noted service-request capabilities awaiting backend integration.
- PR #37 – Public product detail endpoint: Reviewed product retrieval, input validation, product/vendor visibility rules and location-based distance information.
- PR #39 – Portal authentication guards and logout: Identified duplicate portal route declarations, including original unprotected routes alongside guarded routes, and recommended removing the unprotected duplicates before merging.
- PR #40 – API routes documentation: Reviewed route and role documentation and suggested making endpoint paths explicit.
  These are review contributions and are not claims of authorship of the code in those pull requests.

Deployment, presentation and PLP submission support

- Assisted the team with deployment-related activities for the Chiro project.
- Helped prepare the project presentation and organise the material used to explain the project, its features and team contributions.
- Helped prepare and complete the Power Learn Project (PLP) submission form.
- Supported the organisation of project information and contribution details for submission.
  Integration and documentation support
- Worked with feature branches and pull requests as part of the team's Git workflow.
- Reviewed API documentation and distinguished implemented routes from planned functionality.
- Contributed to project setup and contribution documentation.
  Validation recorded
- Prisma Client generation completed successfully.
- Four pending Prisma migrations were applied to the development database.
- npx tsc --noEmit completed without errors.
- git diff --check completed without reported issues.

6. Team Collaboration and Integration
   The team worked across separate frontend and backend workstreams and integrated functionality through shared API contracts, Git branches and pull requests.

Documented collaboration included:

- Backend A providing authentication, role checks, vendor and product APIs for frontend integration.
- Backend B providing cart, checkout, order and delivery APIs for shopper and portal workflows.
- Frontend A consuming shopper-facing APIs and keeping sample/preview functionality distinct from live backend functionality.
- Frontend B consuming existing admin, vendor and rider/tasker APIs for the three portals.
- Team members reviewing pull requests and coordinating database, product-category and API requirements.
- Use of feature branches and the shared main and develop branches during integration.

7. Testing and Validation Summary
   The source material records different kinds of verification. Monica's additional deployment and PLP submission support is recorded as team-support work; specific deployment steps, deployment ownership and submission-form fields were not provided. The different kinds of verification should not be treated as equivalent:
   Area Verification recorded
   Frontend A shopper work Production builds and responsive browser checks across mobile, tablet and desktop widths; feature-specific API/browser checks are described in the build log
   Frontend B portals Frontend production build and signed-out protected-route checks; valid-role end-to-end testing remains outstanding
   Backend A Build/test checks were largely run with Claude Code, as reported by Vincent; individual automated test coverage is not itemised in his note
   Backend B Manual curl testing of cart, checkout, stock conflicts, delivery transitions, tasker acceptance and demo data; no automated endpoint tests were written
   Monica's integration support Prisma Client generation, four migrations, TypeScript check and Git whitespace check

8. Technologies and Tools
   The project contribution records identify the following technologies and tools:

- React
- TypeScript
- NestJS
- Prisma ORM
- PostgreSQL
- Neon
- Node.js and npm
- JWT authentication
- bcrypt
- Git and GitHub
- Tailwind CSS
- React Router
- shadcn/ui
- Lucide React
- Claude Code (reported by Backend A)

9. Outstanding Work and Integration Handoffs
   The following items were identified as incomplete, requiring further integration, or needing a team decision in the source material:

- Complete the vendor monthly product performance report (Issue #6).
- Confirm the status and integration of the public product detail endpoint (PR #37).
- Complete automated checkout and delivery-status tests.
- Agree order cancellation and stock-restoration behaviour.
- Agree delivery fees and payment handling before enabling live checkout.
- Establish the live tasker-account creation process.
- Complete end-to-end testing of Admin, Vendor and Tasker portals with valid role-specific accounts.
- Connect service requests, conversations, provider quotes, booking confirmation and payments to backend APIs.
- Define a separate backend contract for general errand requests and tasker assignment.
- Establish a public approved-vendor storefront and product API.
- Add backend persistence for wishlist and user-owned address-book records.
- Apply and configure pending media migrations and Cloudinary credentials before enabling live media uploads.
- Keep demo/test records clearly labelled and review their removal or replacement before production launch.
- Review the full acceptance criteria for shopper issue #7 before closing it.
  A feature described as a preview, sample, disabled action or pending integration in the build log must not be reported as a completed live backend workflow.

10. Repository and Evidence
    Project repository:
    https://github.com/isikamonica-lgtm/chiro

Relevant recorded evidence includes:

- Backend A pull requests: #12, #16, #25, #27, #32 and #37.
- Backend B pull requests: #20, #21, #35 and the additional admin orders/delivery and selling-unit work noted above.
- Frontend B portal contribution statement covering Admin, Vendor and Tasker portals.
- Frontend A shopper build log dated 2026-12-03 to 2026-12-05.
- Monica's documented support for integration, pull-request reviews, deployment activities, project presentation preparation and the PLP submission form.
  Documentation note: This file records the contributions and verification described in the available team statements and development log. Pull-request statuses can change, and unspecified PR numbers, usernames, commit authorship and final merge status should be checked against GitHub before final submission. This document does not claim that every planned feature is complete or that reviewed work was authored by the reviewer.s
