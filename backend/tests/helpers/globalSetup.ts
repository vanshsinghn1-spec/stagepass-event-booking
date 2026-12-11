import { execSync } from 'node:child_process';
import path from 'node:path';

export default function setup(): void {
  const backendRoot = path.resolve(__dirname, '../..');
  const testDbUrl = 'file:./test.db';

  execSync('npx prisma migrate deploy', {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: 'pipe'
  });
}
