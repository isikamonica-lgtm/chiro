ALTER TABLE "Vendor" ADD COLUMN "imageUrl" TEXT;

CREATE TABLE "ProductMedia" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "assetId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "ProductMedia_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProductMedia_productId_assetId_key" ON "ProductMedia"("productId", "assetId");
CREATE UNIQUE INDEX "ProductMedia_productId_position_key" ON "ProductMedia"("productId", "position");
CREATE INDEX "ProductMedia_assetId_idx" ON "ProductMedia"("assetId");
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductMedia" ADD CONSTRAINT "ProductMedia_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
