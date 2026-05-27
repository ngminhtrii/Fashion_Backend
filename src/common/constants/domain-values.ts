export type UserRole = "user" | "admin";

export type OtpType = "email_verify" | "password_reset";

export type CategoryType =
  | "clothing"
  | "footwear"
  | "headwear"
  | "bag"
  | "belt";

export type ColorType = "solid" | "half";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipping"
  | "completed"
  | "cancelled"
  | "refunded";

export type ShippingStatus =
  | "pending"
  | "packing"
  | "shipping"
  | "delivered"
  | "delivery_failed"
  | "returned";

export type PaymentMethod = "cod" | "vnpay";

export type PaymentStatus =
  | "pending"
  | "unpaid"
  | "paid"
  | "failed"
  | "refunded"
  | "partial_refund";

export type PaymentGateway = "vnpay";

export type PaymentTransactionStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "refunded";

export type CouponType = "percent" | "fixed";

export type CouponStatus = "active" | "inactive" | "expired" | "archived";

export type CancelRequestStatus = "pending" | "approved" | "rejected";

export type ArticleStatus = "draft" | "published" | "archived";

export type BlogContentType =
  | "seo_article"
  | "fashion_blog"
  | "trend_article"
  | "product_marketing"
  | "outfit_inspiration"
  | "styling_guide";
