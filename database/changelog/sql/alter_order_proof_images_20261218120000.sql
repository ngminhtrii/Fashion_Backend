ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "pickup_proof_url" TEXT;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "delivery_proof_url" TEXT;
