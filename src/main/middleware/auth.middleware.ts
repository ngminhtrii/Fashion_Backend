import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../util/jwt';
import { errorResponse } from '../util/response';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    if (!token) {
      errorResponse(res, 'Authentication required', 401);
      return;
    }

    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, isActive: true, isVerified: true },
    });

    if (!user) {
      errorResponse(res, 'User not found', 401);
      return;
    }

    if (!user.isActive) {
      errorResponse(res, 'Your account has been blocked', 403);
      return;
    }

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch {
    errorResponse(res, 'Invalid or expired token', 401);
  }
};
