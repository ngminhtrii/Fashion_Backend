import prisma from "../config/database";

const DEFAULT_ID = "default";

export const homepageSettingRepository = {
  findSingleton() {
    return prisma.homepageSetting.findUnique({ where: { id: DEFAULT_ID } });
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
    return prisma.homepageSetting.upsert({
      where: { id: DEFAULT_ID },
      create: { id: DEFAULT_ID, ...data },
      update: data,
    });
  },
};
