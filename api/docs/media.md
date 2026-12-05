# Cloudinary media setup

Chiro uploads media through the authenticated Nest API. Cloudinary credentials stay in the backend. The frontend receives a public HTTPS delivery URL and media metadata, not credentials.

## Configure the environment

1. In the Cloudinary Console, choose the product environment for Chiro. Find its cloud name and open **Settings > API Keys** for the API key and secret. See the [official credentials guide](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials).
2. Add these values to your local `api/.env` and the API hosting environment. Do not put them in `web/.env` or commit `.env`.

   ```dotenv
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   ```

3. From `api/`, install dependencies and generate the client:

   ```powershell
   npm ci
   npx prisma generate
   ```

4. Apply migrations to the intended database with `npx prisma migrate deploy`. This includes `20261205090000_add_media_assets` and any pending phone/photo migrations. The live API applies them during its Render build.
5. Restart the API on port 1510. The Vite frontend sends `/api/media/upload` through its existing proxy to `/media/upload`.
6. Sign in, open **My account > Profile & security**, choose a photo and press **Save profile**. Confirm it appears in Cloudinary and still appears after refreshing the account.

No upload preset or frontend Cloudinary SDK is required. Server-side uploads use the official Node SDK's authenticated `upload_stream` method. Uploads return HTTP 503 until all credentials are present; other API routes remain usable.

## Upload contract

`POST /media/upload`, with a valid bearer token and `multipart/form-data`:

| Field | Value |
| --- | --- |
| `purpose` | `profile`, `product` or `store` |
| `file` | One binary image or video file |

Do not set the multipart Content-Type manually; the browser must provide its boundary. Use `uploadMedia(file, purpose)` from `web/src/features/shopper/media.ts`.

| Purpose | Allowed roles | Allowed media |
| --- | --- | --- |
| Profile | Any active signed-in user | JPEG, PNG or WebP, at most 5 MB |
| Product | Vendor or admin | Images up to 5 MB; MP4 or WebM up to 20 MB and 120 seconds |
| Store | Vendor or admin | JPEG, PNG or WebP, at most 5 MB |

Example response fields: `id`, `publicId`, `url`, `resourceType`, `format`, `bytes`, `width`, `height`, `duration`. Keep the returned media ID and public ID available for attachment and future lifecycle operations. Uploading does not publish a product or approve a vendor.

The API generates a unique ID under `chiro/users/{userId}/{purpose}/`, disallows overwrites and restricts Cloudinary formats. MediaAsset stores its owner and metadata. Only an uploaded profile image belonging to the current user can be assigned as a new profile photo. Existing inline photos may remain unchanged until replaced; new inline photo URLs are not accepted as uploads.

## Frontend behaviour and remaining work

- Profile photos are converted to a small JPEG locally, previewed immediately, uploaded when Save profile is pressed, then attached by saving the returned URL. The image data is not stored in the profile database field.
- If upload succeeds but profile save fails, retry saving the returned URL without uploading the file again. Upload failures keep the preview available for retry. Development account previews never upload to Cloudinary.
- Product and store upload helpers are ready for their editors. The current Product table still has a single imageUrl; multiple media attachments and a six-item gallery limit need the agreed product API contract.
- Existing static brand assets and catalogue fixtures remain local. This integration does not bulk-upload them.
- These URLs deliver public marketplace media. Private application documents need a separate access-controlled design.
- A database failure or rejected uploaded video triggers Cloudinary cleanup. If cleanup fails, the API logs a generic warning without credentials. Removing or replacing a successfully saved profile photo detaches it; it does not delete the old cloud asset. A retention/cleanup job and attachment lifecycle remain future work.

## Verification

Run `npm run test:media` from `api/`. It builds the API and runs isolated Node tests for upload ownership, permissions, limits, missing configuration, provider failures, cleanup and the authenticated multipart HTTP route. Cloudinary and the database are mocked; HTTP authentication uses a real signed JWT. Tests do not upload to Cloudinary or change a database.

Frontend verification covers upload-before-profile-save, error/retry handling and removal using intercepted API responses. A real upload still needs configured credentials and the migration applied.
