ALTER TABLE "User"
ADD COLUMN "userCode" INTEGER;

WITH ranked_users AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, id ASC) AS next_code
  FROM "User"
  WHERE "userCode" IS NULL
)
UPDATE "User" AS u
SET "userCode" = r.next_code
FROM ranked_users AS r
WHERE u.id = r.id;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "User" WHERE "userCode" > 99999) THEN
    RAISE EXCEPTION 'Cannot assign userCode: existing users exceed 99999 records';
  END IF;
END $$;

CREATE UNIQUE INDEX "User_userCode_key" ON "User"("userCode");
