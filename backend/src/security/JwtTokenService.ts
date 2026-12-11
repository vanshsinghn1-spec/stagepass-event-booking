import jwt, { SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../domain/errors/DomainError';
import { ITokenService, TokenPayload } from '../domain/ports/ITokenService';

/** JWT-backed implementation of ITokenService. */
export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: SignOptions['expiresIn'] = '24h'
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      if (!decoded.sub || !decoded.email || !decoded.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return {
        sub: String(decoded.sub),
        email: String(decoded.email),
        role: decoded.role === 'ADMIN' ? 'ADMIN' : 'USER'
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }
}
