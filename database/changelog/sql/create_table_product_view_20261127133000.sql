-- Recently viewed products: one row per customer and product.
CREATE SEQUENCE IF NOT EXISTS product_view_id_seq;

CREATE TABLE IF NOT EXISTS "product_view" (
    "product_view_id" TEXT NOT NULL DEFAULT nextval('product_view_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_view_pkey" PRIMARY KEY ("product_view_id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "product_view_user_id_product_id_key"
    ON "product_view"("user_id", "product_id");
CREATE INDEX IF NOT EXISTS "product_view_user_id_viewed_at_idx"
    ON "product_view"("user_id", "viewed_at" DESC);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'product_view_user_id_fkey'
    ) THEN
        ALTER TABLE "product_view"
            ADD CONSTRAINT "product_view_user_id_fkey"
            FOREIGN KEY ("user_id") REFERENCES "user"("user_id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'product_view_product_id_fkey'
    ) THEN
        ALTER TABLE "product_view"
            ADD CONSTRAINT "product_view_product_id_fkey"
            FOREIGN KEY ("product_id") REFERENCES "product"("product_id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
