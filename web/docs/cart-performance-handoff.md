# Cart API performance: help requested

Could you help me investigate the time it takes to add a product to the cart? The frontend now shows a spinner and “Adding…” feedback while waiting, but the API response itself is still noticeably slow.

On 10 December 2026, a direct request to the local Nest API, using our hosted development database and a TEST buyer, returned these timings:

| Request | Duration |
| --- | --- |
| GET /cart | 2.42 seconds |
| POST /cart/items, adding one TEST item | 4.69 seconds |
| Second GET /cart | 2.36 seconds |

This is one development sample, not a production benchmark. The test cart was restored afterward. These timings bypass the browser and Vite, so the wait is also present in the API path.

In CartService.addItem, the request checks the product, obtains the cart, reads the existing line, saves the quantity, and returns getCart. These are sequential Prisma calls; the final getCart also uses an upsert and includes item/product/vendor records. This identifies places to profile, but does not establish the duration of each SQL query.

Could we measure the query/connection timings, check API-to-database region and pooling, and see whether we can reduce unnecessary round trips? Cold-start effects have not been measured. Any optimization should preserve ownership checks, stock validation and correct behaviour for simultaneous requests.

The frontend continues to update the badge and show “Product added to cart” only after confirmation. Uncertain failures require refreshing the saved cart before another addition.

Related release follow-up: a two-vendor checkout previously hit Prisma P2028 at 5,370 ms against a 5,000 ms transaction timeout; a later attempt succeeded. Checkout transaction duration needs a separate review too.
