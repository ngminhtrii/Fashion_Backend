import prisma from '../config/database';

export const userRepository = {
  findAuthContext(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, isActive: true, isVerified: true },
    });
  },
};
