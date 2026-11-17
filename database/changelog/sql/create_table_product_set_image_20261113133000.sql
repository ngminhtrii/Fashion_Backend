-- Gallery ảnh cho product set: upload + ref ảnh product/variant
ALTER TABLE "product_set"
  ADD COLUMN IF NOT EXISTS "cover_image_public_id" TEXT;

CREATE SEQUENCE IF NOT EXISTS product_set_image_id_seq;

CREATE TABLE IF NOT EXISTS "product_set_image" (
    "product_set_image_id" TEXT NOT NULL DEFAULT nextval('product_set_image_id_seq'::regclass)::text,
    "product_set_id" TEXT NOT NULL,
    "source_type" TEXT NOT NULL,
    "url" TEXT,
    "public_id" TEXT,
    "product_id" TEXT,
    "product_image_id" TEXT,
    "variant_image_id" TEXT,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_set_image_pkey" PRIMARY KEY ("product_set_image_id"),
    CONSTRAINT "product_set_image_source_type_check"
      CHECK ("source_type" IN ('upload', 'product', 'variant'))
);

CREATE INDEX IF NOT EXISTS "product_set_image_set_id_idx"
  ON "product_set_image"("product_set_id");
CREATE INDEX IF NOT EXISTS "product_set_image_product_id_idx"
  ON "product_set_image"("product_id");
CREATE INDEX IF NOT EXISTS "product_set_image_visible_idx"
  ON "product_set_image"("product_set_id", "is_visible");

CREATE UNIQUE INDEX IF NOT EXISTS "product_set_image_upload_public_id_key"
  ON "product_set_image"("public_id")
  WHERE "source_type" = 'upload' AND "public_id" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "product_set_image_product_ref_key"
  ON "product_set_image"("product_set_id", "product_image_id")
  WHERE "product_image_id" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "product_set_image_variant_ref_key"
  ON "product_set_image"("product_set_id", "variant_image_id")
  WHERE "variant_image_id" IS NOT NULL;

DO $$
BEGIN
  ALTER TABLE "product_set_image"
    ADD CONSTRAINT "product_set_image_product_set_id_fkey"
    FOREIGN KEY ("product_set_id") REFERENCES "product_set"("product_set_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "product_set_image"
    ADD CONSTRAINT "product_set_image_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "product_set_image"
    ADD CONSTRAINT "product_set_image_product_image_id_fkey"
    FOREIGN KEY ("product_image_id") REFERENCES "product_image"("product_image_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "product_set_image"
    ADD CONSTRAINT "product_set_image_variant_image_id_fkey"
    FOREIGN KEY ("variant_image_id") REFERENCES "variant_image"("variant_image_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
