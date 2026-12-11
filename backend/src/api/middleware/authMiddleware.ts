import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors/DomainError';
import { ITokenService, TokenPayload } from '../../domain/ports/ITokenService';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/** Verifies the Bearer JWT and attaches the decoded user payload to req.user. */
export function createAuthMiddleware(tokenService: ITokenService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedError('Missing authentication token');
    }

    req.user = tokenService.verify(token);
    next();
  };
}

/** Restricts route access to users with the ADMIN role. */
export function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  if (req.user.role !== 'ADMIN') {
    throw new ForbiddenError('Admin access is required for this action');
  }
  next();
}
