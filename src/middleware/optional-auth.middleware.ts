import { Response, NextFunction } from 'express';
import { verifyAccessToken } from '../common/utils/jwt';
import { userRepository } from '../repository/user.repository';
import { AuthRequest } from './auth.middleware';

/**
 * Attaches req.user when a valid Bearer token is present; continues as guest otherwise.
 */
export const optionalAuthenticate = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      next();
      return;
    }
    const token = authHeader.substring(7);
    const decoded = verifyAccessToken(token);
    const user = await userRepository.findAuthContext(decoded.id);
    if (user?.isActive) {
      req.user = { id: user.id, email: user.email, role: user.role };
    }
  } catch {
    // guest
  }
  next();
};
