ALTER TABLE "product_set"
  ADD COLUMN IF NOT EXISTS "sale_status" TEXT NOT NULL DEFAULT 'selling';

DO $$
BEGIN
  ALTER TABLE "product_set"
    ADD CONSTRAINT "product_set_sale_status_check"
    CHECK ("sale_status" IN ('selling', 'paused', 'stopped'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

UPDATE "product_set"
SET "sale_status" = CASE
  WHEN "is_active" = true THEN 'selling'
  ELSE 'paused'
END;

CREATE INDEX IF NOT EXISTS "product_set_sale_status_idx"
  ON "product_set"("sale_status");
