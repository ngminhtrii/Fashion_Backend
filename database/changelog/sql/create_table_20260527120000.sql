-- Fashion e-commerce — consolidated schema (no PostgreSQL ENUM types).
-- All status / role / type columns use TEXT; validate in application code.

-- ---------------------------------------------------------------------------
-- Sequences (numeric string IDs: nextval(...)::text)
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS user_id_seq;
CREATE SEQUENCE IF NOT EXISTS address_id_seq;
CREATE SEQUENCE IF NOT EXISTS session_id_seq;
CREATE SEQUENCE IF NOT EXISTS otp_id_seq;
CREATE SEQUENCE IF NOT EXISTS brand_id_seq;
CREATE SEQUENCE IF NOT EXISTS category_id_seq;
CREATE SEQUENCE IF NOT EXISTS color_id_seq;
CREATE SEQUENCE IF NOT EXISTS size_id_seq;
CREATE SEQUENCE IF NOT EXISTS product_id_seq;
CREATE SEQUENCE IF NOT EXISTS product_image_id_seq;
CREATE SEQUENCE IF NOT EXISTS variant_id_seq;
CREATE SEQUENCE IF NOT EXISTS variant_image_id_seq;
CREATE SEQUENCE IF NOT EXISTS variant_size_id_seq;
CREATE SEQUENCE IF NOT EXISTS cart_id_seq;
CREATE SEQUENCE IF NOT EXISTS cart_item_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_item_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_status_history_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_payment_history_id_seq;
CREATE SEQUENCE IF NOT EXISTS cancel_request_id_seq;
CREATE SEQUENCE IF NOT EXISTS coupon_id_seq;
CREATE SEQUENCE IF NOT EXISTS user_coupon_id_seq;
CREATE SEQUENCE IF NOT EXISTS review_id_seq;
CREATE SEQUENCE IF NOT EXISTS review_like_id_seq;
CREATE SEQUENCE IF NOT EXISTS wishlist_id_seq;
CREATE SEQUENCE IF NOT EXISTS chat_session_id_seq;
CREATE SEQUENCE IF NOT EXISTS chat_message_id_seq;
CREATE SEQUENCE IF NOT EXISTS blog_category_id_seq;
CREATE SEQUENCE IF NOT EXISTS blog_tag_id_seq;
CREATE SEQUENCE IF NOT EXISTS blog_article_id_seq;
CREATE SEQUENCE IF NOT EXISTS blog_seo_id_seq;
CREATE SEQUENCE IF NOT EXISTS blog_product_ref_id_seq;
CREATE SEQUENCE IF NOT EXISTS ai_content_gen_id_seq;
CREATE SEQUENCE IF NOT EXISTS featured_article_id_seq;
CREATE SEQUENCE IF NOT EXISTS trending_keyword_id_seq;

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------
CREATE TABLE "user" (
    "user_id" TEXT NOT NULL DEFAULT nextval('user_id_seq'::regclass)::text,
    "user_code" INTEGER,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "phone" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "blocked_at" TIMESTAMP(3),
    "avatar_url" TEXT,
    "avatar_public_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_pkey" PRIMARY KEY ("user_id")
);

CREATE UNIQUE INDEX "user_email_key" ON "user"("email");
CREATE UNIQUE INDEX "user_user_code_key" ON "user"("user_code");
CREATE INDEX "user_role_idx" ON "user"("role");
CREATE INDEX "user_is_active_idx" ON "user"("is_active");

CREATE TABLE "address" (
    "address_id" TEXT NOT NULL DEFAULT nextval('address_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "ward" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "address_pkey" PRIMARY KEY ("address_id")
);

CREATE INDEX "address_user_id_idx" ON "address"("user_id");

CREATE TABLE "session" (
    "session_id" TEXT NOT NULL DEFAULT nextval('session_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "user_agent" TEXT,
    "ip" TEXT,
    "browser_name" TEXT,
    "os_name" TEXT,
    "last_active" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "session_pkey" PRIMARY KEY ("session_id")
);

CREATE UNIQUE INDEX "session_refresh_token_key" ON "session"("refresh_token");
CREATE INDEX "session_user_id_idx" ON "session"("user_id");

CREATE TABLE "otp" (
    "otp_id" TEXT NOT NULL DEFAULT nextval('otp_id_seq'::regclass)::text,
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "otp_pkey" PRIMARY KEY ("otp_id")
);

CREATE INDEX "otp_email_type_idx" ON "otp"("email", "type");

CREATE TABLE "brand" (
    "brand_id" TEXT NOT NULL DEFAULT nextval('brand_id_seq'::regclass)::text,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "logo_url" TEXT,
    "logo_public_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "brand_pkey" PRIMARY KEY ("brand_id")
);

CREATE UNIQUE INDEX "brand_slug_key" ON "brand"("slug");
CREATE INDEX "brand_is_active_idx" ON "brand"("is_active");
CREATE INDEX "brand_deleted_at_idx" ON "brand"("deleted_at");

CREATE TABLE "category" (
    "category_id" TEXT NOT NULL DEFAULT nextval('category_id_seq'::regclass)::text,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "banner_title" TEXT,
    "banner_subtitle" TEXT,
    "banner_image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "category_pkey" PRIMARY KEY ("category_id")
);

CREATE UNIQUE INDEX "category_slug_key" ON "category"("slug");
CREATE INDEX "category_type_idx" ON "category"("type");
CREATE INDEX "category_is_active_idx" ON "category"("is_active");
CREATE INDEX "category_deleted_at_idx" ON "category"("deleted_at");

CREATE TABLE "homepage_setting" (
    "homepage_setting_id" TEXT NOT NULL,
    "hero_title" TEXT NOT NULL DEFAULT '',
    "hero_subtitle" TEXT NOT NULL DEFAULT '',
    "hero_image_url" TEXT NOT NULL DEFAULT '',
    "hero_button_text" TEXT NOT NULL DEFAULT '',
    "hero_button_link" TEXT NOT NULL DEFAULT '',
    "side_title" TEXT NOT NULL DEFAULT '',
    "side_subtitle" TEXT NOT NULL DEFAULT '',
    "side_image_url" TEXT NOT NULL DEFAULT '',
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "homepage_setting_pkey" PRIMARY KEY ("homepage_setting_id")
);

INSERT INTO "homepage_setting" (
    "homepage_setting_id",
    "hero_title",
    "hero_subtitle",
    "hero_image_url",
    "hero_button_text",
    "hero_button_link",
    "side_title",
    "side_subtitle",
    "side_image_url"
) VALUES (
    'default',
    '',
    '',
    '',
    '',
    '/products',
    '',
    '',
    ''
);

CREATE TABLE "color" (
    "color_id" TEXT NOT NULL DEFAULT nextval('color_id_seq'::regclass)::text,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "colors" TEXT[],
    "type" TEXT NOT NULL DEFAULT 'solid',
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "color_pkey" PRIMARY KEY ("color_id")
);

CREATE INDEX "color_deleted_at_idx" ON "color"("deleted_at");

CREATE TABLE "size" (
    "size_id" TEXT NOT NULL DEFAULT nextval('size_id_seq'::regclass)::text,
    "value" INTEGER NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "size_pkey" PRIMARY KEY ("size_id")
);

CREATE INDEX "size_type_idx" ON "size"("type");
CREATE INDEX "size_deleted_at_idx" ON "size"("deleted_at");

CREATE TABLE "product" (
    "product_id" TEXT NOT NULL DEFAULT nextval('product_id_seq'::regclass)::text,
    "product_code" INTEGER,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "gender" TEXT,
    "colors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "styles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "occasions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "fits" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "seasons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "num_reviews" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_pkey" PRIMARY KEY ("product_id")
);

CREATE UNIQUE INDEX "product_slug_key" ON "product"("slug");
CREATE UNIQUE INDEX "product_product_code_key" ON "product"("product_code");
CREATE INDEX "product_category_id_idx" ON "product"("category_id");
CREATE INDEX "product_brand_id_idx" ON "product"("brand_id");
CREATE INDEX "product_product_code_idx" ON "product"("product_code");
CREATE INDEX "product_is_active_idx" ON "product"("is_active");
CREATE INDEX "product_deleted_at_idx" ON "product"("deleted_at");
CREATE INDEX "product_rating_idx" ON "product"("rating");
CREATE INDEX "product_fts_idx" ON "product" USING GIN (
    to_tsvector('simple', coalesce("name", '') || ' ' || coalesce("description", ''))
)
WHERE "deleted_at" IS NULL AND "is_active" = true;

CREATE TABLE "product_image" (
    "product_image_id" TEXT NOT NULL DEFAULT nextval('product_image_id_seq'::regclass)::text,
    "product_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "is_main" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_image_pkey" PRIMARY KEY ("product_image_id")
);

CREATE INDEX "product_image_product_id_idx" ON "product_image"("product_id");

CREATE TABLE "variant" (
    "variant_id" TEXT NOT NULL DEFAULT nextval('variant_id_seq'::regclass)::text,
    "product_id" TEXT NOT NULL,
    "color_id" TEXT NOT NULL,
    "price" DECIMAL(12, 0) NOT NULL,
    "cost_price" DECIMAL(12, 0) NOT NULL,
    "percent_discount" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "variant_pkey" PRIMARY KEY ("variant_id")
);

CREATE INDEX "variant_product_id_deleted_at_idx" ON "variant"("product_id", "deleted_at");
CREATE INDEX "variant_color_id_idx" ON "variant"("color_id");
CREATE INDEX "variant_is_active_idx" ON "variant"("is_active");
CREATE INDEX "variant_deleted_at_idx" ON "variant"("deleted_at");

CREATE TABLE "variant_image" (
    "variant_image_id" TEXT NOT NULL DEFAULT nextval('variant_image_id_seq'::regclass)::text,
    "variant_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "is_main" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "variant_image_pkey" PRIMARY KEY ("variant_image_id")
);

CREATE INDEX "variant_image_variant_id_idx" ON "variant_image"("variant_id");

CREATE TABLE "variant_size" (
    "variant_size_id" TEXT NOT NULL DEFAULT nextval('variant_size_id_seq'::regclass)::text,
    "variant_id" TEXT NOT NULL,
    "size_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "sku" TEXT,
    "is_size_available" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "variant_size_pkey" PRIMARY KEY ("variant_size_id")
);

CREATE UNIQUE INDEX "variant_size_variant_id_size_id_key" ON "variant_size"("variant_id", "size_id");
CREATE INDEX "variant_size_variant_id_idx" ON "variant_size"("variant_id");
CREATE INDEX "variant_size_size_id_idx" ON "variant_size"("size_id");

CREATE TABLE "cart" (
    "cart_id" TEXT NOT NULL DEFAULT nextval('cart_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cart_pkey" PRIMARY KEY ("cart_id")
);

CREATE UNIQUE INDEX "cart_user_id_key" ON "cart"("user_id");

CREATE TABLE "cart_item" (
    "cart_item_id" TEXT NOT NULL DEFAULT nextval('cart_item_id_seq'::regclass)::text,
    "cart_id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "size_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(12, 0) NOT NULL,
    "product_name" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "is_selected" BOOLEAN NOT NULL DEFAULT true,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "unavailable_reason" TEXT,
    CONSTRAINT "cart_item_pkey" PRIMARY KEY ("cart_item_id")
);

CREATE INDEX "cart_item_cart_id_idx" ON "cart_item"("cart_id");
CREATE UNIQUE INDEX "cart_item_cart_id_variant_id_size_id_key" ON "cart_item"("cart_id", "variant_id", "size_id");

CREATE TABLE "order" (
    "order_id" TEXT NOT NULL DEFAULT nextval('order_id_seq'::regclass)::text,
    "code" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "shipping_name" TEXT NOT NULL,
    "shipping_phone" TEXT NOT NULL,
    "shipping_province" TEXT NOT NULL,
    "shipping_district" TEXT NOT NULL,
    "shipping_ward" TEXT NOT NULL,
    "shipping_detail" TEXT NOT NULL,
    "note" TEXT,
    "sub_total" DECIMAL(12, 0) NOT NULL,
    "shipping_fee" DECIMAL(12, 0) NOT NULL DEFAULT 30000,
    "discount" DECIMAL(12, 0) NOT NULL DEFAULT 0,
    "total_after_discount_and_shipping" DECIMAL(12, 0) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "shipping_status" TEXT NOT NULL DEFAULT 'pending',
    "inventory_deducted" BOOLEAN NOT NULL DEFAULT false,
    "coupon_id" TEXT,
    "coupon_code" TEXT,
    "coupon_type" TEXT,
    "coupon_value" DECIMAL(12, 0),
    "coupon_max_discount" DECIMAL(12, 0),
    "payment_method" TEXT NOT NULL,
    "payment_status" TEXT NOT NULL DEFAULT 'unpaid',
    "payment_transaction_id" TEXT,
    "paid_at" TIMESTAMP(3),
    "has_cancel_request" BOOLEAN NOT NULL DEFAULT false,
    "cancel_reason" TEXT,
    "cancelled_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "confirmed_at" TIMESTAMP(3),
    "shipping_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "order_pkey" PRIMARY KEY ("order_id")
);

CREATE UNIQUE INDEX "order_code_key" ON "order"("code");
CREATE INDEX "order_user_id_created_at_idx" ON "order"("user_id", "created_at");
CREATE INDEX "order_status_idx" ON "order"("status");
CREATE INDEX "order_shipping_status_idx" ON "order"("shipping_status");
CREATE INDEX "order_payment_status_idx" ON "order"("payment_status");
CREATE INDEX "order_created_at_idx" ON "order"("created_at");

CREATE TABLE "order_item" (
    "order_item_id" TEXT NOT NULL DEFAULT nextval('order_item_id_seq'::regclass)::text,
    "order_id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "size_id" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(12, 0) NOT NULL,
    "image" TEXT NOT NULL,
    CONSTRAINT "order_item_pkey" PRIMARY KEY ("order_item_id")
);

CREATE INDEX "order_item_order_id_idx" ON "order_item"("order_id");
CREATE INDEX "order_item_variant_id_idx" ON "order_item"("variant_id");

CREATE TABLE "order_status_history" (
    "order_status_history_id" TEXT NOT NULL DEFAULT nextval('order_status_history_id_seq'::regclass)::text,
    "order_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "note" TEXT,
    "updated_by_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("order_status_history_id")
);

CREATE INDEX "order_status_history_order_id_idx" ON "order_status_history"("order_id");

CREATE TABLE "order_payment_history" (
    "order_payment_history_id" TEXT NOT NULL DEFAULT nextval('order_payment_history_id_seq'::regclass)::text,
    "order_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "transaction_id" TEXT,
    "amount" DECIMAL(12, 0),
    "method" TEXT,
    "response_data" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_payment_history_pkey" PRIMARY KEY ("order_payment_history_id")
);

CREATE INDEX "order_payment_history_order_id_idx" ON "order_payment_history"("order_id");

CREATE TABLE "payment_transaction" (
    "payment_transaction_id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "order_id" TEXT NOT NULL,
    "gateway" TEXT NOT NULL,
    "gateway_txn_ref" TEXT,
    "transaction_no" TEXT,
    "amount" DECIMAL(12, 0) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "response_code" TEXT,
    "raw_response" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_transaction_pkey" PRIMARY KEY ("payment_transaction_id")
);

CREATE UNIQUE INDEX "payment_transaction_gateway_txn_ref_key" ON "payment_transaction"("gateway_txn_ref");
CREATE INDEX "payment_transaction_order_id_idx" ON "payment_transaction"("order_id");
CREATE INDEX "payment_transaction_gateway_status_idx" ON "payment_transaction"("gateway", "status");

CREATE TABLE "cancel_request" (
    "cancel_request_id" TEXT NOT NULL DEFAULT nextval('cancel_request_id_seq'::regclass)::text,
    "order_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "admin_response" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cancel_request_pkey" PRIMARY KEY ("cancel_request_id")
);

CREATE UNIQUE INDEX "cancel_request_order_id_key" ON "cancel_request"("order_id");
CREATE INDEX "cancel_request_user_id_idx" ON "cancel_request"("user_id");
CREATE INDEX "cancel_request_status_idx" ON "cancel_request"("status");

CREATE TABLE "coupon" (
    "coupon_id" TEXT NOT NULL DEFAULT nextval('coupon_id_seq'::regclass)::text,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" DECIMAL(12, 0) NOT NULL,
    "max_discount" DECIMAL(12, 0),
    "min_order_value" DECIMAL(12, 0) NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "max_uses" INTEGER,
    "current_uses" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "coupon_pkey" PRIMARY KEY ("coupon_id")
);

CREATE UNIQUE INDEX "coupon_code_key" ON "coupon"("code");
CREATE INDEX "coupon_status_idx" ON "coupon"("status");
CREATE INDEX "coupon_is_public_idx" ON "coupon"("is_public");

CREATE TABLE "user_coupon" (
    "user_coupon_id" TEXT NOT NULL DEFAULT nextval('user_coupon_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "coupon_id" TEXT NOT NULL,
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "used_at" TIMESTAMP(3),
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "user_coupon_pkey" PRIMARY KEY ("user_coupon_id")
);

CREATE INDEX "user_coupon_user_id_idx" ON "user_coupon"("user_id");
CREATE UNIQUE INDEX "user_coupon_user_id_coupon_id_key" ON "user_coupon"("user_id", "coupon_id");

CREATE TABLE "review" (
    "review_id" TEXT NOT NULL DEFAULT nextval('review_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "order_item_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "number_of_likes" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "deleted_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "review_pkey" PRIMARY KEY ("review_id")
);

CREATE UNIQUE INDEX "review_order_item_id_key" ON "review"("order_item_id");
CREATE INDEX "review_product_id_deleted_at_idx" ON "review"("product_id", "deleted_at");
CREATE INDEX "review_user_id_deleted_at_idx" ON "review"("user_id", "deleted_at");
CREATE INDEX "review_rating_idx" ON "review"("rating");

CREATE TABLE "review_like" (
    "review_like_id" TEXT NOT NULL DEFAULT nextval('review_like_id_seq'::regclass)::text,
    "review_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "review_like_pkey" PRIMARY KEY ("review_like_id")
);

CREATE INDEX "review_like_review_id_idx" ON "review_like"("review_id");
CREATE INDEX "review_like_user_id_idx" ON "review_like"("user_id");
CREATE UNIQUE INDEX "review_like_review_id_user_id_key" ON "review_like"("review_id", "user_id");

CREATE TABLE "wishlist" (
    "wishlist_id" TEXT NOT NULL DEFAULT nextval('wishlist_id_seq'::regclass)::text,
    "user_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "variant_id" TEXT,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "wishlist_pkey" PRIMARY KEY ("wishlist_id")
);

CREATE INDEX "wishlist_user_id_idx" ON "wishlist"("user_id");
CREATE UNIQUE INDEX "wishlist_user_id_product_id_key" ON "wishlist"("user_id", "product_id");

-- AI chat
CREATE TABLE "chat_session" (
    "chat_session_id" TEXT NOT NULL DEFAULT nextval('chat_session_id_seq'::regclass)::text,
    "user_id" TEXT,
    "guest_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "chat_session_pkey" PRIMARY KEY ("chat_session_id")
);

CREATE INDEX "chat_session_user_id_idx" ON "chat_session"("user_id");
CREATE INDEX "chat_session_guest_id_idx" ON "chat_session"("guest_id");

CREATE TABLE "chat_message" (
    "chat_message_id" TEXT NOT NULL DEFAULT nextval('chat_message_id_seq'::regclass)::text,
    "chat_session_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chat_message_pkey" PRIMARY KEY ("chat_message_id")
);

CREATE INDEX "chat_message_chat_session_id_created_at_idx" ON "chat_message"("chat_session_id", "created_at");

-- Blog / CMS
CREATE TABLE "blog_category" (
    "blog_category_id" TEXT NOT NULL DEFAULT nextval('blog_category_id_seq'::regclass)::text,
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
    "blog_tag_id" TEXT NOT NULL DEFAULT nextval('blog_tag_id_seq'::regclass)::text,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "blog_tag_pkey" PRIMARY KEY ("blog_tag_id")
);

CREATE UNIQUE INDEX "blog_tag_slug_key" ON "blog_tag"("slug");

CREATE TABLE "blog_article" (
    "blog_article_id" TEXT NOT NULL DEFAULT nextval('blog_article_id_seq'::regclass)::text,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "cover_image_url" TEXT,
    "content_type" TEXT NOT NULL DEFAULT 'fashion_blog',
    "tone" TEXT,
    "audience" TEXT,
    "language" TEXT NOT NULL DEFAULT 'vi',
    "season" TEXT,
    "gender" TEXT,
    "style" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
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

CREATE TABLE "blog_seo" (
    "blog_seo_id" TEXT NOT NULL DEFAULT nextval('blog_seo_id_seq'::regclass)::text,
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

CREATE TABLE "blog_product_reference" (
    "blog_product_ref_id" TEXT NOT NULL DEFAULT nextval('blog_product_ref_id_seq'::regclass)::text,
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

CREATE TABLE "blog_article_tag" (
    "blog_article_id" TEXT NOT NULL,
    "blog_tag_id" TEXT NOT NULL,
    CONSTRAINT "blog_article_tag_pkey" PRIMARY KEY ("blog_article_id", "blog_tag_id")
);

CREATE TABLE "ai_content_generation_history" (
    "ai_content_gen_id" TEXT NOT NULL DEFAULT nextval('ai_content_gen_id_seq'::regclass)::text,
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

CREATE TABLE "featured_article" (
    "featured_article_id" TEXT NOT NULL DEFAULT nextval('featured_article_id_seq'::regclass)::text,
    "blog_article_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active_from" TIMESTAMP(3),
    "active_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "featured_article_pkey" PRIMARY KEY ("featured_article_id")
);

CREATE UNIQUE INDEX "featured_article_blog_article_id_key" ON "featured_article"("blog_article_id");
CREATE INDEX "featured_article_sort_order_idx" ON "featured_article"("sort_order");

CREATE TABLE "trending_keyword" (
    "trending_keyword_id" TEXT NOT NULL DEFAULT nextval('trending_keyword_id_seq'::regclass)::text,
    "keyword" TEXT NOT NULL,
    "search_count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "trending_keyword_pkey" PRIMARY KEY ("trending_keyword_id")
);

CREATE UNIQUE INDEX "trending_keyword_keyword_key" ON "trending_keyword"("keyword");
CREATE INDEX "trending_keyword_is_active_search_count_idx" ON "trending_keyword"("is_active", "search_count");

-- ---------------------------------------------------------------------------
-- Foreign keys
-- ---------------------------------------------------------------------------
ALTER TABLE "address"
    ADD CONSTRAINT "address_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "session"
    ADD CONSTRAINT "session_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product"
    ADD CONSTRAINT "product_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "category"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "product"
    ADD CONSTRAINT "product_brand_id_fkey"
    FOREIGN KEY ("brand_id") REFERENCES "brand"("brand_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "product_image"
    ADD CONSTRAINT "product_image_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "variant"
    ADD CONSTRAINT "variant_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "variant"
    ADD CONSTRAINT "variant_color_id_fkey"
    FOREIGN KEY ("color_id") REFERENCES "color"("color_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "variant_image"
    ADD CONSTRAINT "variant_image_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "variant"("variant_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "variant_size"
    ADD CONSTRAINT "variant_size_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "variant"("variant_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "variant_size"
    ADD CONSTRAINT "variant_size_size_id_fkey"
    FOREIGN KEY ("size_id") REFERENCES "size"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "cart"
    ADD CONSTRAINT "cart_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_item"
    ADD CONSTRAINT "cart_item_cart_id_fkey"
    FOREIGN KEY ("cart_id") REFERENCES "cart"("cart_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_item"
    ADD CONSTRAINT "cart_item_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "variant"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "cart_item"
    ADD CONSTRAINT "cart_item_size_id_fkey"
    FOREIGN KEY ("size_id") REFERENCES "size"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order"
    ADD CONSTRAINT "order_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_item"
    ADD CONSTRAINT "order_item_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_item"
    ADD CONSTRAINT "order_item_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "variant"("variant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_item"
    ADD CONSTRAINT "order_item_size_id_fkey"
    FOREIGN KEY ("size_id") REFERENCES "size"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_status_history"
    ADD CONSTRAINT "order_status_history_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_payment_history"
    ADD CONSTRAINT "order_payment_history_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payment_transaction"
    ADD CONSTRAINT "payment_transaction_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cancel_request"
    ADD CONSTRAINT "cancel_request_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "cancel_request"
    ADD CONSTRAINT "cancel_request_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_coupon"
    ADD CONSTRAINT "user_coupon_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "user_coupon"
    ADD CONSTRAINT "user_coupon_coupon_id_fkey"
    FOREIGN KEY ("coupon_id") REFERENCES "coupon"("coupon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "review"
    ADD CONSTRAINT "review_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "review"
    ADD CONSTRAINT "review_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "review"
    ADD CONSTRAINT "review_order_item_id_fkey"
    FOREIGN KEY ("order_item_id") REFERENCES "order_item"("order_item_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "review_like"
    ADD CONSTRAINT "review_like_review_id_fkey"
    FOREIGN KEY ("review_id") REFERENCES "review"("review_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "review_like"
    ADD CONSTRAINT "review_like_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "wishlist"
    ADD CONSTRAINT "wishlist_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "wishlist"
    ADD CONSTRAINT "wishlist_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "wishlist"
    ADD CONSTRAINT "wishlist_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "variant"("variant_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "chat_session"
    ADD CONSTRAINT "chat_session_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chat_message"
    ADD CONSTRAINT "chat_message_chat_session_id_fkey"
    FOREIGN KEY ("chat_session_id") REFERENCES "chat_session"("chat_session_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blog_article"
    ADD CONSTRAINT "blog_article_author_id_fkey"
    FOREIGN KEY ("author_id") REFERENCES "user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "blog_article"
    ADD CONSTRAINT "blog_article_blog_category_id_fkey"
    FOREIGN KEY ("blog_category_id") REFERENCES "blog_category"("blog_category_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "blog_seo"
    ADD CONSTRAINT "blog_seo_blog_article_id_fkey"
    FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blog_product_reference"
    ADD CONSTRAINT "blog_product_reference_blog_article_id_fkey"
    FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blog_product_reference"
    ADD CONSTRAINT "blog_product_reference_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "product"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blog_article_tag"
    ADD CONSTRAINT "blog_article_tag_blog_article_id_fkey"
    FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "blog_article_tag"
    ADD CONSTRAINT "blog_article_tag_blog_tag_id_fkey"
    FOREIGN KEY ("blog_tag_id") REFERENCES "blog_tag"("blog_tag_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ai_content_generation_history"
    ADD CONSTRAINT "ai_content_generation_history_blog_article_id_fkey"
    FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "featured_article"
    ADD CONSTRAINT "featured_article_blog_article_id_fkey"
    FOREIGN KEY ("blog_article_id") REFERENCES "blog_article"("blog_article_id") ON DELETE CASCADE ON UPDATE CASCADE;
