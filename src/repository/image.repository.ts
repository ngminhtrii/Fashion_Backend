import prisma from "../config/database";

export const imageRepository = {
  /**
   * Tìm thông tin ảnh đại diện của người dùng
   * @param userId ID người dùng
   * @returns Promise<{ id: string; avatarUrl: string | null; avatarPublicId: string | null }>
   */
  findUserAvatarFields(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, avatarUrl: true, avatarPublicId: true },
    });
  },

  /**
   * Cập nhật ảnh đại diện của người dùng
   * @param userId ID người dùng
   * @param avatarUrl URL ảnh đại diện
   * @param avatarPublicId ID ảnh đại diện
   * @returns Promise<{ id: string; avatarUrl: string | null; avatarPublicId: string | null }>
   */
  updateAvatar(userId: string, avatarUrl: string, avatarPublicId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { avatarUrl, avatarPublicId },
    });
  },

  /**
   * Xóa ảnh đại diện của người dùng
   * @param userId ID người dùng
   * @returns Promise<{ id: string; avatarUrl: string | null; avatarPublicId: string | null }>
   */
  clearAvatar(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null, avatarPublicId: null },
    });
  },
};
