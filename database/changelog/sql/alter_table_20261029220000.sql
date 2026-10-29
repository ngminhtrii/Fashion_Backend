ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "shipper_id" TEXT;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "assigned_at" TIMESTAMP(3);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "picked_up_at" TIMESTAMP(3);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "delivery_failed_at" TIMESTAMP(3);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "delivery_fail_reason" TEXT;

CREATE INDEX IF NOT EXISTS "order_shipper_id_idx" ON "order"("shipper_id");

DO $$
BEGIN
  ALTER TABLE "order"
    ADD CONSTRAINT "order_shipper_id_fkey"
    FOREIGN KEY ("shipper_id") REFERENCES "user"("user_id")
    ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

UPDATE "order" SET status = 'preparing' WHERE status = 'processing';
UPDATE "order" SET status = 'delivering' WHERE status = 'shipping';
UPDATE "order" SET status = 'delivered' WHERE status = 'completed';

UPDATE order_status_history SET status = 'preparing' WHERE status = 'processing';
UPDATE order_status_history SET status = 'delivering' WHERE status = 'shipping';
UPDATE order_status_history SET status = 'delivered' WHERE status = 'completed';
