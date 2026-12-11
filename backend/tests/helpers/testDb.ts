import { PrismaClient } from '@prisma/client';

const testDbUrl = 'file:./test.db';

/**
 * Creates a PrismaClient connected to the isolated file-based SQLite test database.
 * Schema migrations are applied once by Vitest globalSetup.
 */
export function createTestPrismaClient(): PrismaClient {
  process.env.DATABASE_URL = testDbUrl;
  return new PrismaClient({
    datasources: {
      db: { url: testDbUrl }
    }
  });
}

/** Clears all tables in foreign-key safe order between integration tests. */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
