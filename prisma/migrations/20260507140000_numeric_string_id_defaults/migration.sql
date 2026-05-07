-- Configure database-generated numeric string IDs for all primary key columns.
-- IDs are stored as TEXT, generated from per-table sequences: "1", "2", "3", ...

DO $$
BEGIN
  -- user
  CREATE SEQUENCE IF NOT EXISTS user_id_seq;
  PERFORM setval('user_id_seq', GREATEST(COALESCE((SELECT MAX(user_id::bigint) FROM "user" WHERE user_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE "user" ALTER COLUMN user_id SET DEFAULT nextval('user_id_seq'::regclass)::text;

  -- address
  CREATE SEQUENCE IF NOT EXISTS address_id_seq;
  PERFORM setval('address_id_seq', GREATEST(COALESCE((SELECT MAX(address_id::bigint) FROM address WHERE address_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE address ALTER COLUMN address_id SET DEFAULT nextval('address_id_seq'::regclass)::text;

  -- session
  CREATE SEQUENCE IF NOT EXISTS session_id_seq;
  PERFORM setval('session_id_seq', GREATEST(COALESCE((SELECT MAX(session_id::bigint) FROM session WHERE session_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE session ALTER COLUMN session_id SET DEFAULT nextval('session_id_seq'::regclass)::text;

  -- otp
  CREATE SEQUENCE IF NOT EXISTS otp_id_seq;
  PERFORM setval('otp_id_seq', GREATEST(COALESCE((SELECT MAX(otp_id::bigint) FROM otp WHERE otp_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE otp ALTER COLUMN otp_id SET DEFAULT nextval('otp_id_seq'::regclass)::text;

  -- brand
  CREATE SEQUENCE IF NOT EXISTS brand_id_seq;
  PERFORM setval('brand_id_seq', GREATEST(COALESCE((SELECT MAX(brand_id::bigint) FROM brand WHERE brand_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE brand ALTER COLUMN brand_id SET DEFAULT nextval('brand_id_seq'::regclass)::text;

  -- category
  CREATE SEQUENCE IF NOT EXISTS category_id_seq;
  PERFORM setval('category_id_seq', GREATEST(COALESCE((SELECT MAX(category_id::bigint) FROM category WHERE category_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE category ALTER COLUMN category_id SET DEFAULT nextval('category_id_seq'::regclass)::text;

  -- color
  CREATE SEQUENCE IF NOT EXISTS color_id_seq;
  PERFORM setval('color_id_seq', GREATEST(COALESCE((SELECT MAX(color_id::bigint) FROM color WHERE color_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE color ALTER COLUMN color_id SET DEFAULT nextval('color_id_seq'::regclass)::text;

  -- size
  CREATE SEQUENCE IF NOT EXISTS size_id_seq;
  PERFORM setval('size_id_seq', GREATEST(COALESCE((SELECT MAX(size_id::bigint) FROM size WHERE size_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE size ALTER COLUMN size_id SET DEFAULT nextval('size_id_seq'::regclass)::text;

  -- product
  CREATE SEQUENCE IF NOT EXISTS product_id_seq;
  PERFORM setval('product_id_seq', GREATEST(COALESCE((SELECT MAX(product_id::bigint) FROM product WHERE product_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE product ALTER COLUMN product_id SET DEFAULT nextval('product_id_seq'::regclass)::text;

  -- product_image
  CREATE SEQUENCE IF NOT EXISTS product_image_id_seq;
  PERFORM setval('product_image_id_seq', GREATEST(COALESCE((SELECT MAX(product_image_id::bigint) FROM product_image WHERE product_image_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE product_image ALTER COLUMN product_image_id SET DEFAULT nextval('product_image_id_seq'::regclass)::text;

  -- variant
  CREATE SEQUENCE IF NOT EXISTS variant_id_seq;
  PERFORM setval('variant_id_seq', GREATEST(COALESCE((SELECT MAX(variant_id::bigint) FROM variant WHERE variant_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE variant ALTER COLUMN variant_id SET DEFAULT nextval('variant_id_seq'::regclass)::text;

  -- variant_image
  CREATE SEQUENCE IF NOT EXISTS variant_image_id_seq;
  PERFORM setval('variant_image_id_seq', GREATEST(COALESCE((SELECT MAX(variant_image_id::bigint) FROM variant_image WHERE variant_image_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE variant_image ALTER COLUMN variant_image_id SET DEFAULT nextval('variant_image_id_seq'::regclass)::text;

  -- variant_size
  CREATE SEQUENCE IF NOT EXISTS variant_size_id_seq;
  PERFORM setval('variant_size_id_seq', GREATEST(COALESCE((SELECT MAX(variant_size_id::bigint) FROM variant_size WHERE variant_size_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE variant_size ALTER COLUMN variant_size_id SET DEFAULT nextval('variant_size_id_seq'::regclass)::text;

  -- cart
  CREATE SEQUENCE IF NOT EXISTS cart_id_seq;
  PERFORM setval('cart_id_seq', GREATEST(COALESCE((SELECT MAX(cart_id::bigint) FROM cart WHERE cart_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE cart ALTER COLUMN cart_id SET DEFAULT nextval('cart_id_seq'::regclass)::text;

  -- cart_item
  CREATE SEQUENCE IF NOT EXISTS cart_item_id_seq;
  PERFORM setval('cart_item_id_seq', GREATEST(COALESCE((SELECT MAX(cart_item_id::bigint) FROM cart_item WHERE cart_item_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE cart_item ALTER COLUMN cart_item_id SET DEFAULT nextval('cart_item_id_seq'::regclass)::text;

  -- order
  CREATE SEQUENCE IF NOT EXISTS order_id_seq;
  PERFORM setval('order_id_seq', GREATEST(COALESCE((SELECT MAX(order_id::bigint) FROM "order" WHERE order_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE "order" ALTER COLUMN order_id SET DEFAULT nextval('order_id_seq'::regclass)::text;

  -- order_item
  CREATE SEQUENCE IF NOT EXISTS order_item_id_seq;
  PERFORM setval('order_item_id_seq', GREATEST(COALESCE((SELECT MAX(order_item_id::bigint) FROM order_item WHERE order_item_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE order_item ALTER COLUMN order_item_id SET DEFAULT nextval('order_item_id_seq'::regclass)::text;

  -- order_status_history
  CREATE SEQUENCE IF NOT EXISTS order_status_history_id_seq;
  PERFORM setval('order_status_history_id_seq', GREATEST(COALESCE((SELECT MAX(order_status_history_id::bigint) FROM order_status_history WHERE order_status_history_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE order_status_history ALTER COLUMN order_status_history_id SET DEFAULT nextval('order_status_history_id_seq'::regclass)::text;

  -- order_payment_history
  CREATE SEQUENCE IF NOT EXISTS order_payment_history_id_seq;
  PERFORM setval('order_payment_history_id_seq', GREATEST(COALESCE((SELECT MAX(order_payment_history_id::bigint) FROM order_payment_history WHERE order_payment_history_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE order_payment_history ALTER COLUMN order_payment_history_id SET DEFAULT nextval('order_payment_history_id_seq'::regclass)::text;

  -- cancel_request
  CREATE SEQUENCE IF NOT EXISTS cancel_request_id_seq;
  PERFORM setval('cancel_request_id_seq', GREATEST(COALESCE((SELECT MAX(cancel_request_id::bigint) FROM cancel_request WHERE cancel_request_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE cancel_request ALTER COLUMN cancel_request_id SET DEFAULT nextval('cancel_request_id_seq'::regclass)::text;

  -- coupon
  CREATE SEQUENCE IF NOT EXISTS coupon_id_seq;
  PERFORM setval('coupon_id_seq', GREATEST(COALESCE((SELECT MAX(coupon_id::bigint) FROM coupon WHERE coupon_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE coupon ALTER COLUMN coupon_id SET DEFAULT nextval('coupon_id_seq'::regclass)::text;

  -- user_coupon
  CREATE SEQUENCE IF NOT EXISTS user_coupon_id_seq;
  PERFORM setval('user_coupon_id_seq', GREATEST(COALESCE((SELECT MAX(user_coupon_id::bigint) FROM user_coupon WHERE user_coupon_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE user_coupon ALTER COLUMN user_coupon_id SET DEFAULT nextval('user_coupon_id_seq'::regclass)::text;

  -- review
  CREATE SEQUENCE IF NOT EXISTS review_id_seq;
  PERFORM setval('review_id_seq', GREATEST(COALESCE((SELECT MAX(review_id::bigint) FROM review WHERE review_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE review ALTER COLUMN review_id SET DEFAULT nextval('review_id_seq'::regclass)::text;

  -- review_like
  CREATE SEQUENCE IF NOT EXISTS review_like_id_seq;
  PERFORM setval('review_like_id_seq', GREATEST(COALESCE((SELECT MAX(review_like_id::bigint) FROM review_like WHERE review_like_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE review_like ALTER COLUMN review_like_id SET DEFAULT nextval('review_like_id_seq'::regclass)::text;

  -- wishlist
  CREATE SEQUENCE IF NOT EXISTS wishlist_id_seq;
  PERFORM setval('wishlist_id_seq', GREATEST(COALESCE((SELECT MAX(wishlist_id::bigint) FROM wishlist WHERE wishlist_id ~ '^\d+$'), 0), 1), true);
  ALTER TABLE wishlist ALTER COLUMN wishlist_id SET DEFAULT nextval('wishlist_id_seq'::regclass)::text;
END $$;
