-- Category.type: enum -> free text (Size.type still uses CategoryType enum)
ALTER TABLE "category" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
