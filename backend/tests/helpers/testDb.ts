import { execSync } from 'node:child_process';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const backendRoot = path.resolve(__dirname, '../..');
const testDbUrl = 'file:./test.db';

let isSchemaMigrated = false;

/**
 * Creates a PrismaClient connected to an isolated file-based SQLite test database
 * and ensures all Prisma migrations are applied.
 */
export function createTestPrismaClient(): PrismaClient {
  process.env.DATABASE_URL = testDbUrl;

  if (!isSchemaMigrated) {
    execSync('npx prisma migrate deploy', {
      cwd: backendRoot,
      env: { ...process.env, DATABASE_URL: testDbUrl },
      stdio: 'pipe'
    });
    isSchemaMigrated = true;
  }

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
