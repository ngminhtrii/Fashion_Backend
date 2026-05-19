-- Fashion blog CMS + AI content generation

CREATE TYPE "ArticleStatus" AS ENUM ('draft', 'published', 'archived');
CREATE TYPE "BlogContentType" AS ENUM (
  'seo_article',
  'fashion_blog',
  'trend_article',
  'product_marketing',
  'outfit_inspiration',
  'styling_guide'
);

CREATE TABLE "blog_category" (
    "blog_category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_category_pkey" PRIMARY KEY ("blog_category_id")
);

CREATE UNIQUE INDEX "blog_category_slug_key" ON "blog_category"("slug");
CREATE INDEX "blog_category_is_active_idx" ON "blog_category"("is_active");

CREATE TABLE "blog_tag" (
    "blog_tag_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_tag_pkey" PRIMARY KEY ("blog_tag_id")
);

CREATE UNIQUE INDEX "blog_tag_slug_key" ON "blog_tag"("slug");

CREATE TABLE "blog_article" (
    "blog_article_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "cover_image_url" TEXT,
    "content_type" "BlogContentType" NOT NULL DEFAULT 'fashion_blog',
    "tone" TEXT,
    "audience" TEXT,
    "language" TEXT NOT NULL DEFAULT 'vi',
    "season" TEXT,
    "gender" TEXT,
    "style" TEXT,
    "status" "ArticleStatus" NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMP(3),
    "read_time_minutes" INTEGER NOT NULL DEFAULT 5,
    "hashtags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cta_text" TEXT,
    "cta_link" TEXT,
    "generated_by_ai" BOOLEAN NOT NULL DEFAULT false,
    "regenerate_count" INTEGER NOT NULL DEFAULT 0,
    "author_id" TEXT,
    "blog_category_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_article_pkey" PRIMARY KEY ("blog_article_id")
);

CREATE UNIQUE INDEX "blog_article_slug_key" ON "blog_article"("slug");
CREATE INDEX "blog_article_status_published_at_idx" ON "blog_article"("status", "published_at");
CREATE INDEX "blog_article_blog_category_id_idx" ON "blog_article"("blog_category_id");
CREATE INDEX "blog_article_generated_by_ai_idx" ON "blog_article"("generated_by_ai");

ALTER TABLE "blog_article" ADD CONSTRAINT "blog_article_author_id_fkey"
  FOREIGN KEY ("author_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "blog_article" ADD CONSTRAINT "blog_article_blog_category_id_fkey"
  FOREIGN KEY ("blog_category_id") REFERENCES "blog_category"("blog_category_id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "blog_seo" (
    "blog_seo_id" TEXT NOT NULL,
    "blog_article_id" TEXT NOT NULL,
    "meta_title" TEXT NOT NULL,
    "meta_description" TEXT NOT NULL,
    "og_image_url" TEXT,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "canonical_url" TEXT,
    "schema_json" JSONB,
    "seo_score" INTEGER,
    "internal_links" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_seo_pkey" PRIMARY KEY ("blog_seo_id")
);

CREATE UNIQUE INDEX "blog_seo_blog_article_id_key" ON "blog_seo"("blog_article_id");

ALTER TABLE "blog_seo" ADD CONSTRAINT "blog_seo_blog_article_id_fkey"
  FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "blog_product_reference" (
    "blog_product_ref_id" TEXT NOT NULL,
    "blog_article_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,

    CONSTRAINT "blog_product_reference_pkey" PRIMARY KEY ("blog_product_ref_id")
);

CREATE UNIQUE INDEX "blog_product_reference_blog_article_id_product_id_key"
  ON "blog_product_reference"("blog_article_id", "product_id");
CREATE INDEX "blog_product_reference_blog_article_id_idx" ON "blog_product_reference"("blog_article_id");
CREATE INDEX "blog_product_reference_product_id_idx" ON "blog_product_reference"("product_id");

ALTER TABLE "blog_product_reference" ADD CONSTRAINT "blog_product_reference_blog_article_id_fkey"
  FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blog_product_reference" ADD CONSTRAINT "blog_product_reference_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "blog_article_tag" (
    "blog_article_id" TEXT NOT NULL,
    "blog_tag_id" TEXT NOT NULL,

    CONSTRAINT "blog_article_tag_pkey" PRIMARY KEY ("blog_article_id", "blog_tag_id")
);

ALTER TABLE "blog_article_tag" ADD CONSTRAINT "blog_article_tag_blog_article_id_fkey"
  FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blog_article_tag" ADD CONSTRAINT "blog_article_tag_blog_tag_id_fkey"
  FOREIGN KEY ("blog_tag_id") REFERENCES "blog_tag"("blog_tag_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_content_generation_history" (
    "ai_content_gen_id" TEXT NOT NULL,
    "blog_article_id" TEXT,
    "admin_user_id" TEXT,
    "input_json" JSONB NOT NULL,
    "output_json" JSONB,
    "model" TEXT,
    "status" TEXT NOT NULL DEFAULT 'success',
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_content_generation_history_pkey" PRIMARY KEY ("ai_content_gen_id")
);

CREATE INDEX "ai_content_generation_history_blog_article_id_created_at_idx"
  ON "ai_content_generation_history"("blog_article_id", "created_at");
CREATE INDEX "ai_content_generation_history_admin_user_id_idx"
  ON "ai_content_generation_history"("admin_user_id");

ALTER TABLE "ai_content_generation_history" ADD CONSTRAINT "ai_content_generation_history_blog_article_id_fkey"
  FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "featured_article" (
    "featured_article_id" TEXT NOT NULL,
    "blog_article_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active_from" TIMESTAMP(3),
    "active_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "featured_article_pkey" PRIMARY KEY ("featured_article_id")
);

CREATE UNIQUE INDEX "featured_article_blog_article_id_key" ON "featured_article"("blog_article_id");
CREATE INDEX "featured_article_sort_order_idx" ON "featured_article"("sort_order");

ALTER TABLE "featured_article" ADD CONSTRAINT "featured_article_blog_article_id_fkey"
  FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "trending_keyword" (
    "trending_keyword_id" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "search_count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trending_keyword_pkey" PRIMARY KEY ("trending_keyword_id")
);

CREATE UNIQUE INDEX "trending_keyword_keyword_key" ON "trending_keyword"("keyword");
CREATE INDEX "trending_keyword_is_active_search_count_idx" ON "trending_keyword"("is_active", "search_count");

CREATE SEQUENCE IF NOT EXISTS blog_category_id_seq;
ALTER TABLE "blog_category" ALTER COLUMN "blog_category_id" SET DEFAULT nextval('blog_category_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS blog_tag_id_seq;
ALTER TABLE "blog_tag" ALTER COLUMN "blog_tag_id" SET DEFAULT nextval('blog_tag_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS blog_article_id_seq;
ALTER TABLE "blog_article" ALTER COLUMN "blog_article_id" SET DEFAULT nextval('blog_article_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS blog_seo_id_seq;
ALTER TABLE "blog_seo" ALTER COLUMN "blog_seo_id" SET DEFAULT nextval('blog_seo_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS blog_product_ref_id_seq;
ALTER TABLE "blog_product_reference" ALTER COLUMN "blog_product_ref_id" SET DEFAULT nextval('blog_product_ref_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS ai_content_gen_id_seq;
ALTER TABLE "ai_content_generation_history" ALTER COLUMN "ai_content_gen_id" SET DEFAULT nextval('ai_content_gen_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS featured_article_id_seq;
ALTER TABLE "featured_article" ALTER COLUMN "featured_article_id" SET DEFAULT nextval('featured_article_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS trending_keyword_id_seq;
ALTER TABLE "trending_keyword" ALTER COLUMN "trending_keyword_id" SET DEFAULT nextval('trending_keyword_id_seq'::regclass)::text;
