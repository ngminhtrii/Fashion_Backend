-- Category storefront banners (optional; fallback to name/description in API)
ALTER TABLE "category" ADD COLUMN "banner_title" TEXT,
ADD COLUMN "banner_subtitle" TEXT,
ADD COLUMN "banner_image_url" TEXT;

-- Single-row homepage hero / side panel (PK id = default)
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
