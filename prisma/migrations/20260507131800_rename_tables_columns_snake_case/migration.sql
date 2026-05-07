-- Rename tables/columns to lowercase snake_case and rename id columns to tablename_id.
-- NOTE: We quote identifiers because some names (e.g. "user", "order") are reserved words.

-- 1) Rename tables
ALTER TABLE "User" RENAME TO "user";
ALTER TABLE "Address" RENAME TO "address";
ALTER TABLE "Session" RENAME TO "session";
ALTER TABLE "Otp" RENAME TO "otp";
ALTER TABLE "Brand" RENAME TO "brand";
ALTER TABLE "Category" RENAME TO "category";
ALTER TABLE "Color" RENAME TO "color";
ALTER TABLE "Size" RENAME TO "size";
ALTER TABLE "Product" RENAME TO "product";
ALTER TABLE "ProductImage" RENAME TO "product_image";
ALTER TABLE "Variant" RENAME TO "variant";
ALTER TABLE "VariantImage" RENAME TO "variant_image";
ALTER TABLE "VariantSize" RENAME TO "variant_size";
ALTER TABLE "Cart" RENAME TO "cart";
ALTER TABLE "CartItem" RENAME TO "cart_item";
ALTER TABLE "Order" RENAME TO "order";
ALTER TABLE "OrderItem" RENAME TO "order_item";
ALTER TABLE "OrderStatusHistory" RENAME TO "order_status_history";
ALTER TABLE "OrderPaymentHistory" RENAME TO "order_payment_history";
ALTER TABLE "CancelRequest" RENAME TO "cancel_request";
ALTER TABLE "Coupon" RENAME TO "coupon";
ALTER TABLE "UserCoupon" RENAME TO "user_coupon";
ALTER TABLE "Review" RENAME TO "review";
ALTER TABLE "ReviewLike" RENAME TO "review_like";
ALTER TABLE "Wishlist" RENAME TO "wishlist";

-- 2) Rename columns (id + camelCase -> snake_case)

-- user
ALTER TABLE "user" RENAME COLUMN "id" TO "user_id";
ALTER TABLE "user" RENAME COLUMN "userCode" TO "user_code";
ALTER TABLE "user" RENAME COLUMN "isVerified" TO "is_verified";
ALTER TABLE "user" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "user" RENAME COLUMN "blockedAt" TO "blocked_at";
ALTER TABLE "user" RENAME COLUMN "avatarUrl" TO "avatar_url";
ALTER TABLE "user" RENAME COLUMN "avatarPublicId" TO "avatar_public_id";
ALTER TABLE "user" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "user" RENAME COLUMN "updatedAt" TO "updated_at";

-- address
ALTER TABLE "address" RENAME COLUMN "id" TO "address_id";
ALTER TABLE "address" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "address" RENAME COLUMN "isDefault" TO "is_default";
ALTER TABLE "address" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "address" RENAME COLUMN "updatedAt" TO "updated_at";

-- session
ALTER TABLE "session" RENAME COLUMN "id" TO "session_id";
ALTER TABLE "session" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "session" RENAME COLUMN "refreshToken" TO "refresh_token";
ALTER TABLE "session" RENAME COLUMN "userAgent" TO "user_agent";
ALTER TABLE "session" RENAME COLUMN "browserName" TO "browser_name";
ALTER TABLE "session" RENAME COLUMN "osName" TO "os_name";
ALTER TABLE "session" RENAME COLUMN "lastActive" TO "last_active";
ALTER TABLE "session" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "session" RENAME COLUMN "expiresAt" TO "expires_at";
ALTER TABLE "session" RENAME COLUMN "createdAt" TO "created_at";

-- otp
ALTER TABLE "otp" RENAME COLUMN "id" TO "otp_id";
ALTER TABLE "otp" RENAME COLUMN "expiresAt" TO "expires_at";
ALTER TABLE "otp" RENAME COLUMN "isUsed" TO "is_used";
ALTER TABLE "otp" RENAME COLUMN "createdAt" TO "created_at";

-- brand
ALTER TABLE "brand" RENAME COLUMN "id" TO "brand_id";
ALTER TABLE "brand" RENAME COLUMN "logoUrl" TO "logo_url";
ALTER TABLE "brand" RENAME COLUMN "logoPublicId" TO "logo_public_id";
ALTER TABLE "brand" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "brand" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "brand" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "brand" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "brand" RENAME COLUMN "updatedAt" TO "updated_at";

-- category
ALTER TABLE "category" RENAME COLUMN "id" TO "category_id";
ALTER TABLE "category" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "category" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "category" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "category" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "category" RENAME COLUMN "updatedAt" TO "updated_at";

-- color
ALTER TABLE "color" RENAME COLUMN "id" TO "color_id";
ALTER TABLE "color" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "color" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "color" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "color" RENAME COLUMN "updatedAt" TO "updated_at";

-- size
ALTER TABLE "size" RENAME COLUMN "id" TO "size_id";
ALTER TABLE "size" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "size" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "size" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "size" RENAME COLUMN "updatedAt" TO "updated_at";

-- product
ALTER TABLE "product" RENAME COLUMN "id" TO "product_id";
ALTER TABLE "product" RENAME COLUMN "productCode" TO "product_code";
ALTER TABLE "product" RENAME COLUMN "categoryId" TO "category_id";
ALTER TABLE "product" RENAME COLUMN "brandId" TO "brand_id";
ALTER TABLE "product" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "product" RENAME COLUMN "numReviews" TO "num_reviews";
ALTER TABLE "product" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "product" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "product" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "product" RENAME COLUMN "updatedAt" TO "updated_at";

-- product_image
ALTER TABLE "product_image" RENAME COLUMN "id" TO "product_image_id";
ALTER TABLE "product_image" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "product_image" RENAME COLUMN "publicId" TO "public_id";
ALTER TABLE "product_image" RENAME COLUMN "isMain" TO "is_main";
ALTER TABLE "product_image" RENAME COLUMN "displayOrder" TO "display_order";

-- variant
ALTER TABLE "variant" RENAME COLUMN "id" TO "variant_id";
ALTER TABLE "variant" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "variant" RENAME COLUMN "colorId" TO "color_id";
ALTER TABLE "variant" RENAME COLUMN "costPrice" TO "cost_price";
ALTER TABLE "variant" RENAME COLUMN "percentDiscount" TO "percent_discount";
ALTER TABLE "variant" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "variant" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "variant" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "variant" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "variant" RENAME COLUMN "updatedAt" TO "updated_at";

-- variant_image
ALTER TABLE "variant_image" RENAME COLUMN "id" TO "variant_image_id";
ALTER TABLE "variant_image" RENAME COLUMN "variantId" TO "variant_id";
ALTER TABLE "variant_image" RENAME COLUMN "publicId" TO "public_id";
ALTER TABLE "variant_image" RENAME COLUMN "isMain" TO "is_main";
ALTER TABLE "variant_image" RENAME COLUMN "displayOrder" TO "display_order";

-- variant_size
ALTER TABLE "variant_size" RENAME COLUMN "id" TO "variant_size_id";
ALTER TABLE "variant_size" RENAME COLUMN "variantId" TO "variant_id";
ALTER TABLE "variant_size" RENAME COLUMN "sizeId" TO "size_id";
ALTER TABLE "variant_size" RENAME COLUMN "isSizeAvailable" TO "is_size_available";

-- cart
ALTER TABLE "cart" RENAME COLUMN "id" TO "cart_id";
ALTER TABLE "cart" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "cart" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "cart" RENAME COLUMN "updatedAt" TO "updated_at";

-- cart_item
ALTER TABLE "cart_item" RENAME COLUMN "id" TO "cart_item_id";
ALTER TABLE "cart_item" RENAME COLUMN "cartId" TO "cart_id";
ALTER TABLE "cart_item" RENAME COLUMN "variantId" TO "variant_id";
ALTER TABLE "cart_item" RENAME COLUMN "sizeId" TO "size_id";
ALTER TABLE "cart_item" RENAME COLUMN "productName" TO "product_name";
ALTER TABLE "cart_item" RENAME COLUMN "isSelected" TO "is_selected";
ALTER TABLE "cart_item" RENAME COLUMN "isAvailable" TO "is_available";
ALTER TABLE "cart_item" RENAME COLUMN "unavailableReason" TO "unavailable_reason";

-- order
ALTER TABLE "order" RENAME COLUMN "id" TO "order_id";
ALTER TABLE "order" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "order" RENAME COLUMN "shippingName" TO "shipping_name";
ALTER TABLE "order" RENAME COLUMN "shippingPhone" TO "shipping_phone";
ALTER TABLE "order" RENAME COLUMN "shippingProvince" TO "shipping_province";
ALTER TABLE "order" RENAME COLUMN "shippingDistrict" TO "shipping_district";
ALTER TABLE "order" RENAME COLUMN "shippingWard" TO "shipping_ward";
ALTER TABLE "order" RENAME COLUMN "shippingDetail" TO "shipping_detail";
ALTER TABLE "order" RENAME COLUMN "subTotal" TO "sub_total";
ALTER TABLE "order" RENAME COLUMN "shippingFee" TO "shipping_fee";
ALTER TABLE "order" RENAME COLUMN "totalAfterDiscountAndShipping" TO "total_after_discount_and_shipping";
ALTER TABLE "order" RENAME COLUMN "inventoryDeducted" TO "inventory_deducted";
ALTER TABLE "order" RENAME COLUMN "couponId" TO "coupon_id";
ALTER TABLE "order" RENAME COLUMN "couponCode" TO "coupon_code";
ALTER TABLE "order" RENAME COLUMN "couponType" TO "coupon_type";
ALTER TABLE "order" RENAME COLUMN "couponValue" TO "coupon_value";
ALTER TABLE "order" RENAME COLUMN "couponMaxDiscount" TO "coupon_max_discount";
ALTER TABLE "order" RENAME COLUMN "paymentMethod" TO "payment_method";
ALTER TABLE "order" RENAME COLUMN "paymentStatus" TO "payment_status";
ALTER TABLE "order" RENAME COLUMN "paymentTransactionId" TO "payment_transaction_id";
ALTER TABLE "order" RENAME COLUMN "hasCancelRequest" TO "has_cancel_request";
ALTER TABLE "order" RENAME COLUMN "cancelReason" TO "cancel_reason";
ALTER TABLE "order" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "order" RENAME COLUMN "updatedAt" TO "updated_at";

-- order_item
ALTER TABLE "order_item" RENAME COLUMN "id" TO "order_item_id";
ALTER TABLE "order_item" RENAME COLUMN "orderId" TO "order_id";
ALTER TABLE "order_item" RENAME COLUMN "variantId" TO "variant_id";
ALTER TABLE "order_item" RENAME COLUMN "sizeId" TO "size_id";
ALTER TABLE "order_item" RENAME COLUMN "productName" TO "product_name";

-- order_status_history
ALTER TABLE "order_status_history" RENAME COLUMN "id" TO "order_status_history_id";
ALTER TABLE "order_status_history" RENAME COLUMN "orderId" TO "order_id";
ALTER TABLE "order_status_history" RENAME COLUMN "updatedById" TO "updated_by_id";
ALTER TABLE "order_status_history" RENAME COLUMN "updatedAt" TO "updated_at";

-- order_payment_history
ALTER TABLE "order_payment_history" RENAME COLUMN "id" TO "order_payment_history_id";
ALTER TABLE "order_payment_history" RENAME COLUMN "orderId" TO "order_id";
ALTER TABLE "order_payment_history" RENAME COLUMN "transactionId" TO "transaction_id";
ALTER TABLE "order_payment_history" RENAME COLUMN "responseData" TO "response_data";
ALTER TABLE "order_payment_history" RENAME COLUMN "updatedAt" TO "updated_at";

-- cancel_request
ALTER TABLE "cancel_request" RENAME COLUMN "id" TO "cancel_request_id";
ALTER TABLE "cancel_request" RENAME COLUMN "orderId" TO "order_id";
ALTER TABLE "cancel_request" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "cancel_request" RENAME COLUMN "adminResponse" TO "admin_response";
ALTER TABLE "cancel_request" RENAME COLUMN "resolvedAt" TO "resolved_at";
ALTER TABLE "cancel_request" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "cancel_request" RENAME COLUMN "updatedAt" TO "updated_at";

-- coupon
ALTER TABLE "coupon" RENAME COLUMN "id" TO "coupon_id";
ALTER TABLE "coupon" RENAME COLUMN "maxDiscount" TO "max_discount";
ALTER TABLE "coupon" RENAME COLUMN "minOrderValue" TO "min_order_value";
ALTER TABLE "coupon" RENAME COLUMN "startDate" TO "start_date";
ALTER TABLE "coupon" RENAME COLUMN "endDate" TO "end_date";
ALTER TABLE "coupon" RENAME COLUMN "maxUses" TO "max_uses";
ALTER TABLE "coupon" RENAME COLUMN "currentUses" TO "current_uses";
ALTER TABLE "coupon" RENAME COLUMN "isPublic" TO "is_public";
ALTER TABLE "coupon" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "coupon" RENAME COLUMN "updatedAt" TO "updated_at";

-- user_coupon
ALTER TABLE "user_coupon" RENAME COLUMN "id" TO "user_coupon_id";
ALTER TABLE "user_coupon" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "user_coupon" RENAME COLUMN "couponId" TO "coupon_id";
ALTER TABLE "user_coupon" RENAME COLUMN "collectedAt" TO "collected_at";
ALTER TABLE "user_coupon" RENAME COLUMN "usedAt" TO "used_at";
ALTER TABLE "user_coupon" RENAME COLUMN "isUsed" TO "is_used";

-- review
ALTER TABLE "review" RENAME COLUMN "id" TO "review_id";
ALTER TABLE "review" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "review" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "review" RENAME COLUMN "orderItemId" TO "order_item_id";
ALTER TABLE "review" RENAME COLUMN "numberOfLikes" TO "number_of_likes";
ALTER TABLE "review" RENAME COLUMN "isActive" TO "is_active";
ALTER TABLE "review" RENAME COLUMN "deletedAt" TO "deleted_at";
ALTER TABLE "review" RENAME COLUMN "deletedById" TO "deleted_by_id";
ALTER TABLE "review" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "review" RENAME COLUMN "updatedAt" TO "updated_at";

-- review_like
ALTER TABLE "review_like" RENAME COLUMN "id" TO "review_like_id";
ALTER TABLE "review_like" RENAME COLUMN "reviewId" TO "review_id";
ALTER TABLE "review_like" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "review_like" RENAME COLUMN "createdAt" TO "created_at";

-- wishlist
ALTER TABLE "wishlist" RENAME COLUMN "id" TO "wishlist_id";
ALTER TABLE "wishlist" RENAME COLUMN "userId" TO "user_id";
ALTER TABLE "wishlist" RENAME COLUMN "productId" TO "product_id";
ALTER TABLE "wishlist" RENAME COLUMN "variantId" TO "variant_id";
ALTER TABLE "wishlist" RENAME COLUMN "addedAt" TO "added_at";

