CREATE UNIQUE INDEX IF NOT EXISTS "size_type_value_active_key"
  ON "size" ("type", "value")
  WHERE "deleted_at" IS NULL;
