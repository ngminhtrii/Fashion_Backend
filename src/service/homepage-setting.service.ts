import { UpdateHomepageSettingDto } from "../dto/homepage-setting/homepage-setting.dto";
import { homepageSettingRepository } from "../repository/homepage-setting.repository";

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
    return { data: toPublic(row), message: "Homepage settings retrieved" };
  },

  async update(payload: UpdateHomepageSettingDto) {
    const current = await homepageSettingRepository.findSingleton();
    const merged = {
      heroTitle: payload.heroTitle ?? current?.heroTitle ?? "",
      heroSubtitle: payload.heroSubtitle ?? current?.heroSubtitle ?? "",
      heroImageUrl: payload.heroImageUrl ?? current?.heroImageUrl ?? "",
      heroButtonText: payload.heroButtonText ?? current?.heroButtonText ?? "",
      heroButtonLink: payload.heroButtonLink ?? current?.heroButtonLink ?? "/products",
      sideTitle: payload.sideTitle ?? current?.sideTitle ?? "",
      sideSubtitle: payload.sideSubtitle ?? current?.sideSubtitle ?? "",
      sideImageUrl: payload.sideImageUrl ?? current?.sideImageUrl ?? "",
    };
    const row = await homepageSettingRepository.upsertSingleton(merged);
    return { data: toPublic(row), message: "Homepage settings updated" };
  },
};
