ALTER TABLE "user" ALTER COLUMN "role" TYPE TEXT USING "role"::text;
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'user';

ALTER TABLE "otp" ALTER COLUMN "type" TYPE TEXT USING "type"::text;

ALTER TABLE "color" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
ALTER TABLE "color" ALTER COLUMN "type" SET DEFAULT 'solid';

ALTER TABLE "size" ALTER COLUMN "type" TYPE TEXT USING "type"::text;

ALTER TABLE "order" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "order" ALTER COLUMN "status" SET DEFAULT 'pending';
ALTER TABLE "order" ALTER COLUMN "shipping_status" TYPE TEXT USING "shipping_status"::text;
ALTER TABLE "order" ALTER COLUMN "shipping_status" SET DEFAULT 'pending';
ALTER TABLE "order" ALTER COLUMN "payment_method" TYPE TEXT USING "payment_method"::text;
ALTER TABLE "order" ALTER COLUMN "payment_status" TYPE TEXT USING "payment_status"::text;
ALTER TABLE "order" ALTER COLUMN "payment_status" SET DEFAULT 'unpaid';
ALTER TABLE "order" ALTER COLUMN "coupon_type" TYPE TEXT USING "coupon_type"::text;

ALTER TABLE "order_status_history" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "order_payment_history" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "order_payment_history" ALTER COLUMN "method" TYPE TEXT USING "method"::text;

ALTER TABLE "payment_transaction" ALTER COLUMN "gateway" TYPE TEXT USING "gateway"::text;
ALTER TABLE "payment_transaction" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "payment_transaction" ALTER COLUMN "status" SET DEFAULT 'pending';

ALTER TABLE "cancel_request" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "cancel_request" ALTER COLUMN "status" SET DEFAULT 'pending';
ALTER TABLE "coupon" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
ALTER TABLE "coupon" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "coupon" ALTER COLUMN "status" SET DEFAULT 'active';

ALTER TABLE "chat_message" ALTER COLUMN "role" TYPE TEXT USING "role"::text;
ALTER TABLE "blog_article" ALTER COLUMN "content_type" TYPE TEXT USING "content_type"::text;
ALTER TABLE "blog_article" ALTER COLUMN "content_type" SET DEFAULT 'fashion_blog';
ALTER TABLE "blog_article" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "blog_article" ALTER COLUMN "status" SET DEFAULT 'draft';

DROP TYPE IF EXISTS "ChatMessageRole";
DROP TYPE IF EXISTS "ArticleStatus";
DROP TYPE IF EXISTS "BlogContentType";
DROP TYPE IF EXISTS "PaymentTransactionStatus";
DROP TYPE IF EXISTS "PaymentGateway";
DROP TYPE IF EXISTS "ShippingStatus";
DROP TYPE IF EXISTS "CancelRequestStatus";
DROP TYPE IF EXISTS "CouponStatus";
DROP TYPE IF EXISTS "CouponType";
DROP TYPE IF EXISTS "PaymentStatus";
DROP TYPE IF EXISTS "PaymentMethod";
DROP TYPE IF EXISTS "OrderStatus";
DROP TYPE IF EXISTS "ColorType";
DROP TYPE IF EXISTS "CategoryType";
DROP TYPE IF EXISTS "OtpType";
DROP TYPE IF EXISTS "Role";
