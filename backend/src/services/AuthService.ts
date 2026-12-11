import { PublicUser, User } from '../domain/entities/User';
import { ConflictError, UnauthorizedError } from '../domain/errors/DomainError';
import { IPasswordHasher } from '../domain/ports/IPasswordHasher';
import { ITokenService } from '../domain/ports/ITokenService';
import { IUserRepository } from '../domain/ports/IUserRepository';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/**
 * Handles user registration and authentication.
 * Depends on abstractions (DIP) so hashing, tokens, and storage are testable in isolation.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  /** Registers a standard USER account and returns an auth token. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = this.normalizeEmail(input.email);
    const existing = await this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.userRepository.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      // Always assign standard USER role on self-registration to prevent privilege escalation.
      role: 'USER'
    });

    return this.buildAuthResult(user);
  }

  /** Authenticates credentials and issues a signed token. */
  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = this.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private buildAuthResult(user: User): AuthResult {
    const token = this.tokenService.sign({
      sub: user.id,
      email: user.email,
      role: user.role
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  }
}
