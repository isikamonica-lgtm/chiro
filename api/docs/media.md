# Cloudinary media uploads

Chiro sends selected files to its authenticated Nest API. Only the API uses Cloudinary credentials. It returns a public HTTPS URL and an owned media ID; the frontend then attaches that ID to a product or store. Uploading alone does not publish a listing.

## Setup

1. Put `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` from **the same Cloudinary product environment** in `api/.env` and in the API host's secret settings. Never put them in `web/.env` or commit them.
2. In `api/`, run `npm ci`, `npx prisma migrate deploy`, and `npx prisma generate` against the intended database. The gallery/store migration is `20261210150000_add_product_gallery_store_photo` and depends on the earlier media-assets migration. Restart the API.
3. Sign in and test Profile & security at `/account/profile` or Photos & media at `/vendor/media` in the running app. The latter requires a vendor account and an approved store to attach product galleries.

The API uses Cloudinary's server-side `upload_stream`. No unsigned upload preset or frontend secret is needed. Missing or rejected credentials return HTTP 503 with a safe message. The corrected local development credentials and all ten migrations were verified on 10 December 2026; each deployed environment still needs its own configuration and migration run.

## Files and ownership

| Purpose | Who can upload | Allowed files | Attachment |
| --- | --- | --- | --- |
| `profile` | Any signed-in user | JPG, PNG, WebP; max 5 MB | `PATCH /auth/me` with the returned URL; profile page handles this |
| `store` | Vendor or admin | JPG, PNG, WebP; max 5 MB | `PATCH /media/store` with `{ "assetId": "..." }` |
| `product` | Vendor or admin | Images max 5 MB; MP4/WebM max 20 MB and 120 seconds | `PATCH /media/products/:id` with ordered `{ "assetIds": ["..."] }` |

`POST /media/upload` accepts one `multipart/form-data` request with fields `purpose` and `file`, plus a bearer token. Let the browser set the multipart boundary. The response has `id`, `publicId`, `url`, `resourceType`, `format`, `bytes`, `width`, `height`, and optional `duration`. The server stores owner, purpose, and metadata in `MediaAsset`. Files are named under `chiro/users/{ownerId}/{purpose}/` with unique IDs. A URL or media ID from another account or purpose cannot be attached.

Product galleries have at most six ordered files. The first **must be a photo** and becomes `Product.imageUrl`, so existing product cards use the same cover. `GET /media/products/:id` reads the owner's gallery. `GET /products/:id` exposes the ordered public `media` array and the vendor's `imageUrl`; the listing stays lightweight. Send an empty `assetIds` array to clear the gallery. `PATCH /media/store` accepts `{ "assetId": null }` to remove its photo. The vendor workspace paginates the owner's existing products and provides cover, removal, upload, and explicit Save controls. Profile saves prepare a small JPEG locally and retry a failed profile save without uploading a duplicate.

The shared frontend file picker is `web/src/components/shared/MediaUploadField.tsx`; its upload/validation helper is `web/src/features/shopper/media.ts`. It reports upload progress, keeps successful files if a later upload fails, and saves gallery changes separately. Other future media types may reuse it once their ownership, access, and attachment rules are defined. Service-request evidence, for example, needs private access and should not use this public marketplace path.

## File lifecycle

Invalid uploaded media or a database write failure triggers immediate Cloudinary cleanup. Detaching a successfully stored profile/store/product file leaves its `MediaAsset` and Cloudinary original in place. This allows safe editing and retry but requires a later retention/deletion job to avoid indefinite storage growth. Do not delete a file while another record still references it. Existing static catalogue and brand fixtures are not bulk uploaded.

## Verification

Run `npm run test:media` from `api/`. Its 12 isolated tests cover multipart authentication, ownership, attachment ordering/limits, the cover rule, store photo changes, provider failure and cleanup. Cloudinary/database responses are mocked in these tests. Frontend build and lint provide the compilation checks.

On 10 December 2026, an isolated development test account exercised the full browser → API → Cloudinary → database flow: profile photo, store photo, two product photos and one WebM video, gallery save/reload, public product display, permission rejection, and a phone-width layout. All five uploads succeeded. Its 14 Cloudinary test files from verification and retries were then removed; the clearly labelled test account, store, and product remain as development fixtures.
