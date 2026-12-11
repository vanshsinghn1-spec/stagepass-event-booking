import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/AuthService';
import { IUserRepository, CreateUserInput } from '../../src/domain/ports/IUserRepository';
import { IPasswordHasher } from '../../src/domain/ports/IPasswordHasher';
import { ITokenService, TokenPayload } from '../../src/domain/ports/ITokenService';
import { User } from '../../src/domain/entities/User';
import { ConflictError, UnauthorizedError } from '../../src/domain/errors/DomainError';

class InMemoryUserRepository implements IUserRepository {
  private users: User[] = [];
  private seq = 1;

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const user: User = {
      id: `user-${this.seq++}`,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date('2026-12-11T10:00:00Z')
    };
    this.users.push(user);
    return user;
  }
}

class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }

  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed:${plain}`;
  }
}

class FakeTokenService implements ITokenService {
  sign(payload: TokenPayload): string {
    return `token:${payload.sub}:${payload.role}`;
  }

  verify(token: string): TokenPayload {
    const [, sub, role] = token.split(':');
    return { sub, email: '', role: role as 'USER' | 'ADMIN' };
  }
}

describe('AuthService', () => {
  let userRepo: InMemoryUserRepository;
  let hasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    hasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    authService = new AuthService(userRepo, hasher, tokenService);
  });

  describe('register', () => {
    it('registers a new user with hashed password, USER role, normalized email, and JWT', async () => {
      const result = await authService.register({
        name: 'Alice',
        email: '  Alice@Example.com ',
        password: 'Password123!'
      });

      expect(result.token).toBe('token:user-1:USER');
      expect(result.user).toEqual({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER'
      });

      const stored = await userRepo.findByEmail('alice@example.com');
      expect(stored?.passwordHash).toBe('hashed:Password123!');
    });

    it('rejects duplicate email registration with ConflictError', async () => {
      await authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!'
      });

      await expect(
        authService.register({
          name: 'Alice Two',
          email: 'ALICE@example.com',
          password: 'Password456!'
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'Secret123!'
      });
    });

    it('logs in a valid user and returns JWT and public user profile', async () => {
      const result = await authService.login({
        email: ' BOB@example.com ',
        password: 'Secret123!'
      });

      expect(result.token).toBe('token:user-1:USER');
      expect(result.user).toEqual({
        id: 'user-1',
        name: 'Bob',
        email: 'bob@example.com',
        role: 'USER'
      });
    });

    it('throws UnauthorizedError when email is not registered', async () => {
      await expect(
        authService.login({
          email: 'nobody@example.com',
          password: 'Secret123!'
        })
      ).rejects.toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError when password is incorrect', async () => {
      await expect(
        authService.login({
          email: 'bob@example.com',
          password: 'WrongPassword!'
        })
      ).rejects.toThrow(UnauthorizedError);
    });
  });
});
