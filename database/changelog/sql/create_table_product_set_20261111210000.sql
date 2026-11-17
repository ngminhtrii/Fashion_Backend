-- Product outfit sets (curated by admin)
CREATE SEQUENCE IF NOT EXISTS product_set_id_seq;
CREATE SEQUENCE IF NOT EXISTS product_set_item_id_seq;

CREATE TABLE IF NOT EXISTS "product_set" (
    "product_set_id" TEXT NOT NULL DEFAULT nextval('product_set_id_seq'::regclass)::text,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "cover_image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_set_pkey" PRIMARY KEY ("product_set_id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "product_set_slug_key" ON "product_set"("slug");
CREATE INDEX IF NOT EXISTS "product_set_is_active_idx" ON "product_set"("is_active");
CREATE INDEX IF NOT EXISTS "product_set_deleted_at_idx" ON "product_set"("deleted_at");
CREATE INDEX IF NOT EXISTS "product_set_display_order_idx" ON "product_set"("display_order");

CREATE TABLE IF NOT EXISTS "product_set_item" (
    "product_set_item_id" TEXT NOT NULL DEFAULT nextval('product_set_item_id_seq'::regclass)::text,
    "product_set_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "default_variant_id" TEXT,
    "role_label" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_set_item_pkey" PRIMARY KEY ("product_set_item_id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "product_set_item_set_product_key"
    ON "product_set_item"("product_set_id", "product_id");
CREATE INDEX IF NOT EXISTS "product_set_item_product_set_id_idx"
    ON "product_set_item"("product_set_id");
CREATE INDEX IF NOT EXISTS "product_set_item_product_id_idx"
    ON "product_set_item"("product_id");

DO $$
BEGIN
  ALTER TABLE "product_set_item"
    ADD CONSTRAINT "product_set_item_product_set_id_fkey"
    FOREIGN KEY ("product_set_id") REFERENCES "product_set"("product_set_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "product_set_item"
    ADD CONSTRAINT "product_set_item_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "product_set_item"
    ADD CONSTRAINT "product_set_item_default_variant_id_fkey"
    FOREIGN KEY ("default_variant_id") REFERENCES "variant"("variant_id")
    ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
