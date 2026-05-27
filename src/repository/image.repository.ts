import { selectOne, execute } from "../config/sql-mapper";

export const imageRepository = {
  findUserAvatarFields(userId: string) {
    return selectOne<{ id: string; avatarUrl: string | null; avatarPublicId: string | null }>(
      "ImageMapper", "findUserAvatarFields", { userId }
    );
  },

  async updateAvatar(userId: string, avatarUrl: string, avatarPublicId: string) {
    await execute("ImageMapper", "updateAvatar", { userId, avatarUrl, avatarPublicId });
  },

  async clearAvatar(userId: string) {
    await execute("ImageMapper", "clearAvatar", { userId });
  },
};
