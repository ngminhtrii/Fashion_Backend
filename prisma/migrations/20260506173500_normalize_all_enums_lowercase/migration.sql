-- Normalize enum labels to lowercase across the schema.
DO $$
BEGIN
  -- OtpType
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OtpType' AND e.enumlabel = 'EMAIL_VERIFY') THEN
    ALTER TYPE "OtpType" RENAME VALUE 'EMAIL_VERIFY' TO 'email_verify';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OtpType' AND e.enumlabel = 'PASSWORD_RESET') THEN
    ALTER TYPE "OtpType" RENAME VALUE 'PASSWORD_RESET' TO 'password_reset';
  END IF;

  -- CategoryType
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CategoryType' AND e.enumlabel = 'CLOTHING') THEN
    ALTER TYPE "CategoryType" RENAME VALUE 'CLOTHING' TO 'clothing';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CategoryType' AND e.enumlabel = 'FOOTWEAR') THEN
    ALTER TYPE "CategoryType" RENAME VALUE 'FOOTWEAR' TO 'footwear';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CategoryType' AND e.enumlabel = 'HEADWEAR') THEN
    ALTER TYPE "CategoryType" RENAME VALUE 'HEADWEAR' TO 'headwear';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CategoryType' AND e.enumlabel = 'BAG') THEN
    ALTER TYPE "CategoryType" RENAME VALUE 'BAG' TO 'bag';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CategoryType' AND e.enumlabel = 'BELT') THEN
    ALTER TYPE "CategoryType" RENAME VALUE 'BELT' TO 'belt';
  END IF;

  -- ColorType
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'ColorType' AND e.enumlabel = 'SOLID') THEN
    ALTER TYPE "ColorType" RENAME VALUE 'SOLID' TO 'solid';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'ColorType' AND e.enumlabel = 'HALF') THEN
    ALTER TYPE "ColorType" RENAME VALUE 'HALF' TO 'half';
  END IF;

  -- OrderStatus
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OrderStatus' AND e.enumlabel = 'PENDING') THEN
    ALTER TYPE "OrderStatus" RENAME VALUE 'PENDING' TO 'pending';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OrderStatus' AND e.enumlabel = 'CONFIRMED') THEN
    ALTER TYPE "OrderStatus" RENAME VALUE 'CONFIRMED' TO 'confirmed';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OrderStatus' AND e.enumlabel = 'SHIPPING') THEN
    ALTER TYPE "OrderStatus" RENAME VALUE 'SHIPPING' TO 'shipping';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OrderStatus' AND e.enumlabel = 'DELIVERED') THEN
    ALTER TYPE "OrderStatus" RENAME VALUE 'DELIVERED' TO 'delivered';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'OrderStatus' AND e.enumlabel = 'CANCELLED') THEN
    ALTER TYPE "OrderStatus" RENAME VALUE 'CANCELLED' TO 'cancelled';
  END IF;

  -- PaymentMethod
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'PaymentMethod' AND e.enumlabel = 'COD') THEN
    ALTER TYPE "PaymentMethod" RENAME VALUE 'COD' TO 'cod';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'PaymentMethod' AND e.enumlabel = 'VNPAY') THEN
    ALTER TYPE "PaymentMethod" RENAME VALUE 'VNPAY' TO 'vnpay';
  END IF;

  -- PaymentStatus
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'PaymentStatus' AND e.enumlabel = 'PENDING') THEN
    ALTER TYPE "PaymentStatus" RENAME VALUE 'PENDING' TO 'pending';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'PaymentStatus' AND e.enumlabel = 'PAID') THEN
    ALTER TYPE "PaymentStatus" RENAME VALUE 'PAID' TO 'paid';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'PaymentStatus' AND e.enumlabel = 'FAILED') THEN
    ALTER TYPE "PaymentStatus" RENAME VALUE 'FAILED' TO 'failed';
  END IF;

  -- CouponType
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponType' AND e.enumlabel = 'PERCENT') THEN
    ALTER TYPE "CouponType" RENAME VALUE 'PERCENT' TO 'percent';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponType' AND e.enumlabel = 'FIXED') THEN
    ALTER TYPE "CouponType" RENAME VALUE 'FIXED' TO 'fixed';
  END IF;

  -- CouponStatus
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponStatus' AND e.enumlabel = 'ACTIVE') THEN
    ALTER TYPE "CouponStatus" RENAME VALUE 'ACTIVE' TO 'active';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponStatus' AND e.enumlabel = 'INACTIVE') THEN
    ALTER TYPE "CouponStatus" RENAME VALUE 'INACTIVE' TO 'inactive';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponStatus' AND e.enumlabel = 'EXPIRED') THEN
    ALTER TYPE "CouponStatus" RENAME VALUE 'EXPIRED' TO 'expired';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CouponStatus' AND e.enumlabel = 'ARCHIVED') THEN
    ALTER TYPE "CouponStatus" RENAME VALUE 'ARCHIVED' TO 'archived';
  END IF;

  -- CancelRequestStatus
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CancelRequestStatus' AND e.enumlabel = 'PENDING') THEN
    ALTER TYPE "CancelRequestStatus" RENAME VALUE 'PENDING' TO 'pending';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CancelRequestStatus' AND e.enumlabel = 'APPROVED') THEN
    ALTER TYPE "CancelRequestStatus" RENAME VALUE 'APPROVED' TO 'approved';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'CancelRequestStatus' AND e.enumlabel = 'REJECTED') THEN
    ALTER TYPE "CancelRequestStatus" RENAME VALUE 'REJECTED' TO 'rejected';
  END IF;
END
$$;
