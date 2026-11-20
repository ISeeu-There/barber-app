import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.ts';
import { UserRole } from '../../modules/users/user.model.ts';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

interface AccessTokenPayload extends jwt.JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
  type: 'access';
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const queryToken = typeof req.query.access_token === 'string' ? req.query.access_token.trim() : '';
  return queryToken || null;
}

export function verifyAccessToken(token: string): AuthenticatedUser {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (decoded.type !== 'access' || !decoded.sub || !decoded.role) {
      throw new UnauthorizedError('Invalid access token payload');
    }
    return {
      userId: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    throw new UnauthorizedError('Invalid or expired access token');
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    next(new UnauthorizedError('Missing Bearer authentication token'));
    return;
  }
  try {
    req.authUser = verifyAccessToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      next(
        new ForbiddenError(
          `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}`
        )
      );
      return;
    }
    next();
  };
}
