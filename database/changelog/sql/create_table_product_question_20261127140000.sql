-- Product Q&A: one question, one official answer.
CREATE SEQUENCE IF NOT EXISTS product_question_id_seq;

CREATE TABLE IF NOT EXISTS "product_question" (
    "product_question_id" TEXT NOT NULL DEFAULT nextval('product_question_id_seq'::regclass)::text,
    "product_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "answer" TEXT,
    "answered_by" TEXT,
    "answered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_question_pkey" PRIMARY KEY ("product_question_id"),
    CONSTRAINT "product_question_status_check"
        CHECK ("status" IN ('pending', 'answered', 'hidden'))
);

CREATE INDEX IF NOT EXISTS "product_question_product_id_status_idx"
    ON "product_question"("product_id", "status");
CREATE INDEX IF NOT EXISTS "product_question_status_created_at_idx"
    ON "product_question"("status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "product_question_user_product_idx"
    ON "product_question"("user_id", "product_id");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'product_question_product_id_fkey'
    ) THEN
        ALTER TABLE "product_question"
            ADD CONSTRAINT "product_question_product_id_fkey"
            FOREIGN KEY ("product_id") REFERENCES "product"("product_id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'product_question_user_id_fkey'
    ) THEN
        ALTER TABLE "product_question"
            ADD CONSTRAINT "product_question_user_id_fkey"
            FOREIGN KEY ("user_id") REFERENCES "user"("user_id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'product_question_answered_by_fkey'
    ) THEN
        ALTER TABLE "product_question"
            ADD CONSTRAINT "product_question_answered_by_fkey"
            FOREIGN KEY ("answered_by") REFERENCES "user"("user_id")
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
