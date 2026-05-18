-- Product metadata for AI structured search
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "gender" TEXT;
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "colors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "styles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "occasions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "fits" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "seasons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- PostgreSQL full-text search (simple config — basic Vietnamese/Latin tokenization)
CREATE INDEX IF NOT EXISTS "product_fts_idx" ON "product" USING GIN (
  to_tsvector('simple', coalesce("name", '') || ' ' || coalesce("description", ''))
)
WHERE "deleted_at" IS NULL AND "is_active" = true;
