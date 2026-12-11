import { PrismaClient, User as PrismaUser } from '@prisma/client';
import { User, UserRole } from '../domain/entities/User';
import { CreateUserInput, IUserRepository } from '../domain/ports/IUserRepository';

/** Prisma/SQLite implementation of IUserRepository. */
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    return record ? this.toDomain(record) : null;
  }

  async findById(id: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const record = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role
      }
    });
    return this.toDomain(record);
  }

  private toDomain(record: PrismaUser): User {
    return {
      id: record.id,
      name: record.name,
      email: record.email,
      passwordHash: record.passwordHash,
      role: record.role as UserRole,
      createdAt: record.createdAt
    };
  }
}
