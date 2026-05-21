import prisma from "../config/database";

const DEFAULT_ID = "default";

export const homepageSettingRepository = {
  /**
   * Tìm cấu hình trang chủ singleton
   * @returns Cấu hình trang chủ | null
   */
  findSingleton() {
    return prisma.homepageSetting.findUnique({ where: { id: DEFAULT_ID } });
  },

  /**
   * Tạo hoặc cập nhật cấu hình trang chủ singleton
   * @param data Thông tin cấu hình trang chủ
   * @returns Cấu hình trang chủ
   */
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
