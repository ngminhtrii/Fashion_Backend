ALTER TABLE "Order" ALTER COLUMN "couponType" TYPE "CouponType"
  USING (
    CASE
      WHEN "couponType" IS NULL THEN NULL
      WHEN TRIM("couponType") = '' THEN NULL
      ELSE TRIM("couponType")::"CouponType"
    END
  );

ALTER TABLE "OrderStatusHistory" ALTER COLUMN "status" TYPE "OrderStatus"
  USING "status"::"OrderStatus";

ALTER TABLE "OrderPaymentHistory" ALTER COLUMN "status" TYPE "PaymentStatus"
  USING "status"::"PaymentStatus";

ALTER TABLE "OrderPaymentHistory" ALTER COLUMN "method" TYPE "PaymentMethod"
  USING (
    CASE
      WHEN "method" IS NULL THEN NULL
      ELSE TRIM("method")::"PaymentMethod"
    END
  );

DROP INDEX IF EXISTS "Order_userId_idx";
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

DROP INDEX IF EXISTS "Variant_productId_idx";
CREATE INDEX "Variant_productId_deletedAt_idx" ON "Variant"("productId", "deletedAt");

DROP INDEX IF EXISTS "Review_userId_idx";
DROP INDEX IF EXISTS "Review_productId_idx";
DROP INDEX IF EXISTS "Review_deletedAt_idx";
CREATE INDEX "Review_productId_deletedAt_idx" ON "Review"("productId", "deletedAt");
CREATE INDEX "Review_userId_deletedAt_idx" ON "Review"("userId", "deletedAt");
