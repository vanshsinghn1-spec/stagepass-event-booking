import { UserRole } from '../entities/User';

export interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

/** Abstraction for issuing and verifying authentication tokens. */
export interface ITokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}
