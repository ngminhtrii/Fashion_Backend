-- Drop btree indexes that duplicate UNIQUE constraints (same columns indexed twice)
DROP INDEX IF EXISTS "User_email_idx";
DROP INDEX IF EXISTS "Session_refreshToken_idx";
DROP INDEX IF EXISTS "Brand_slug_idx";
DROP INDEX IF EXISTS "Category_slug_idx";
DROP INDEX IF EXISTS "Product_slug_idx";
DROP INDEX IF EXISTS "Order_code_idx";
DROP INDEX IF EXISTS "Coupon_code_idx";
