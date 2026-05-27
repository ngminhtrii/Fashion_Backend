import { selectOne } from "../config/sql-mapper";
import type { HomepageSettingEntity } from "../types/entities";

export const homepageSettingRepository = {
  findSingleton() {
    return selectOne<HomepageSettingEntity>("HomepageMapper", "findSingleton", {});
  },

  upsertSingleton(data: {
    heroTitle: string;
    heroSubtitle: string;
    heroImageUrl: string;
    heroButtonText: string;
    heroButtonLink: string;
    sideTitle: string;
    sideSubtitle: string;
    sideImageUrl: string;
  }) {
    return selectOne<HomepageSettingEntity>("HomepageMapper", "upsertSingleton", data);
  },
};
