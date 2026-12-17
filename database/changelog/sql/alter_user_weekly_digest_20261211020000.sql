ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS "notify_new_products" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "user_notify_new_products_idx"
  ON "user" ("user_id")
  WHERE "notify_new_products" = true AND "is_active" = true AND "is_verified" = true;

CREATE TABLE IF NOT EXISTS "weekly_product_digest" (
  "week_key" TEXT NOT NULL,
  "period_start" TIMESTAMP(3) NOT NULL,
  "period_end" TIMESTAMP(3) NOT NULL,
  "product_count" INTEGER NOT NULL,
  "recipient_count" INTEGER NOT NULL,
  "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "weekly_product_digest_pkey" PRIMARY KEY ("week_key")
);
