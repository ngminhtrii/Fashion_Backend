-- Add sequential business code for products (00001 -> 99999 display)
ALTER TABLE "Product" ADD COLUMN "productCode" INTEGER;

CREATE UNIQUE INDEX "Product_productCode_key" ON "Product"("productCode");
CREATE INDEX "Product_productCode_idx" ON "Product"("productCode");
