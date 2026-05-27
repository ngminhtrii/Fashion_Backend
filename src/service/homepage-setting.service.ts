import { homepageSettingRepository } from "../repository/homepage-setting.repository";

function asRecord(input: unknown): Record<string, unknown> {
  if (input !== null && typeof input === "object" && !Array.isArray(input)) {
    return input as Record<string, unknown>;
  }
  return {};
}

function pickStr(
  p: Record<string, unknown>,
  camel: string,
  snake: string,
  fallback: string,
): string {
  const a = p[camel];
  const b = p[snake];
  if (typeof a === "string") return a;
  if (typeof b === "string") return b;
  return fallback;
}

const toPublic = (row: {
  id: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroButtonText: string;
  heroButtonLink: string;
  sideTitle: string;
  sideSubtitle: string;
  sideImageUrl: string;
  updatedAt: Date;
}) => ({
  id: row.id,
  heroTitle: row.heroTitle,
  heroSubtitle: row.heroSubtitle,
  heroImageUrl: row.heroImageUrl,
  heroButtonText: row.heroButtonText,
  heroButtonLink: row.heroButtonLink,
  sideTitle: row.sideTitle,
  sideSubtitle: row.sideSubtitle,
  sideImageUrl: row.sideImageUrl,
  updatedAt: row.updatedAt.toISOString(),
});

export const homepageSettingService = {
  /**
   * Lấy cấu hình trang chủ
   * @returns Promise<{ data: HomepageSettingDto; message: string }>
   */
  async getPublic() {
    let row = await homepageSettingRepository.findSingleton();
    if (!row) {
      row = await homepageSettingRepository.upsertSingleton({
        heroTitle: "",
        heroSubtitle: "",
        heroImageUrl: "",
        heroButtonText: "",
        heroButtonLink: "/products",
        sideTitle: "",
        sideSubtitle: "",
        sideImageUrl: "",
      });
    }
    return { data: toPublic(row!), message: "Đã lấy cấu hình trang chủ thành công" };
  },

  /**
   * Cập nhật cấu hình trang chủ
   * @param payload Payload
   * @returns Promise<{ data: HomepageSettingDto; message: string }>
   */
  async update(payload: unknown) {
    const p = asRecord(payload);
    const current = await homepageSettingRepository.findSingleton();
    const merged = {
      heroTitle: pickStr(
        p,
        "heroTitle",
        "hero_title",
        current?.heroTitle ?? "",
      ),
      heroSubtitle: pickStr(
        p,
        "heroSubtitle",
        "hero_subtitle",
        current?.heroSubtitle ?? "",
      ),
      heroImageUrl: pickStr(
        p,
        "heroImageUrl",
        "hero_image_url",
        current?.heroImageUrl ?? "",
      ),
      heroButtonText: pickStr(
        p,
        "heroButtonText",
        "hero_button_text",
        current?.heroButtonText ?? "",
      ),
      heroButtonLink: pickStr(
        p,
        "heroButtonLink",
        "hero_button_link",
        current?.heroButtonLink ?? "/products",
      ),
      sideTitle: pickStr(
        p,
        "sideTitle",
        "side_title",
        current?.sideTitle ?? "",
      ),
      sideSubtitle: pickStr(
        p,
        "sideSubtitle",
        "side_subtitle",
        current?.sideSubtitle ?? "",
      ),
      sideImageUrl: pickStr(
        p,
        "sideImageUrl",
        "side_image_url",
        current?.sideImageUrl ?? "",
      ),
    };
    const row = await homepageSettingRepository.upsertSingleton(merged);
    return { data: toPublic(row!), message: "Đã cập nhật cấu hình trang chủ thành công" };
  },
};
