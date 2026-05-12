CREATE TYPE "ShippingStatus" AS ENUM (
  'pending',
  'packing',
  'shipping',
  'delivered',
  'delivery_failed',
  'returned'
);

ALTER TABLE "order" ADD COLUMN "shipping_status" "ShippingStatus" NOT NULL DEFAULT 'pending';

UPDATE "order" SET "shipping_status" = 'delivered' WHERE "status"::text = 'delivered';
UPDATE "order" SET "shipping_status" = 'shipping' WHERE "status"::text = 'shipping';
UPDATE "order" SET "shipping_status" = 'pending' WHERE "status"::text IN ('pending', 'confirmed', 'cancelled');

ALTER TYPE "OrderStatus" RENAME VALUE 'delivered' TO 'completed';

ALTER TYPE "OrderStatus" ADD VALUE 'processing';
ALTER TYPE "OrderStatus" ADD VALUE 'refunded';

ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'unpaid';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'refunded';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'partial_refund';

COMMIT;

UPDATE "order"
SET "payment_status" = 'unpaid'
WHERE "payment_method" = 'cod' AND "payment_status"::text = 'pending';

ALTER TABLE "order" ALTER COLUMN "payment_status" SET DEFAULT 'unpaid';

CREATE TYPE "PaymentGateway" AS ENUM ('vnpay');

CREATE TYPE "PaymentTransactionStatus" AS ENUM (
  'pending',
  'succeeded',
  'failed',
  'refunded'
);

CREATE TABLE "payment_transaction" (
  "payment_transaction_id" TEXT NOT NULL,
  "order_id" TEXT NOT NULL,
  "gateway" "PaymentGateway" NOT NULL,
  "transaction_no" TEXT,
  "amount" DECIMAL(12,0) NOT NULL,
  "status" "PaymentTransactionStatus" NOT NULL DEFAULT 'pending',
  "response_code" TEXT,
  "raw_response" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_transaction_pkey" PRIMARY KEY ("payment_transaction_id")
);

CREATE INDEX "payment_transaction_order_id_idx" ON "payment_transaction"("order_id");
CREATE INDEX "payment_transaction_gateway_status_idx" ON "payment_transaction"("gateway", "status");

ALTER TABLE "payment_transaction"
  ADD CONSTRAINT "payment_transaction_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "order_shipping_status_idx" ON "order"("shipping_status");
