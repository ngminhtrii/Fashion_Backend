CREATE SEQUENCE IF NOT EXISTS review_image_id_seq;

CREATE TABLE IF NOT EXISTS "review_image" (
    "review_image_id" TEXT NOT NULL DEFAULT nextval('review_image_id_seq'::regclass)::text,
    "review_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "review_image_pkey" PRIMARY KEY ("review_image_id")
);

CREATE INDEX IF NOT EXISTS "review_image_review_id_idx"
  ON "review_image"("review_id");

DO $$
BEGIN
  ALTER TABLE "review_image"
    ADD CONSTRAINT "review_image_review_id_fkey"
    FOREIGN KEY ("review_id") REFERENCES "review"("review_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
