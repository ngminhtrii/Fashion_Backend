import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../common/utils/jwt';
import { errorResponse } from '../common/utils/response';
import { ErrorMessages } from '../common/constants/error-messages.vi';
import { userRepository } from '../repository/user.repository';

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
      errorResponse(res, ErrorMessages.AUTH_REQUIRED, 401);
      return;
    }

    const decoded = verifyAccessToken(token);

    const user = await userRepository.findAuthContext(decoded.id);

    if (!user) {
      errorResponse(res, ErrorMessages.USER_NOT_FOUND, 401);
      return;
    }

    if (!user.isActive) {
      errorResponse(res, ErrorMessages.USER_BLOCKED, 403);
      return;
    }

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch {
    errorResponse(res, ErrorMessages.TOKEN_INVALID, 401);
  }
};
