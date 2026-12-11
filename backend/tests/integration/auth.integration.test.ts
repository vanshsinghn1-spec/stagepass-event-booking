import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app';
import { createTestPrismaClient, resetDatabase } from '../helpers/testDb';
import { IClock } from '../../src/domain/ports/IClock';

class FixedClock implements IClock {
  constructor(private readonly current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
}

describe('Auth API Integration', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    prisma = createTestPrismaClient();
    app = createApp({
      prisma,
      jwtSecret: 'test-jwt-secret-key',
      clock: new FixedClock(new Date('2026-12-12T10:00:00Z'))
    });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with JWT and USER role', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER'
      });
    });

    it('returns 400 for invalid email or short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'J',
          email: 'not-an-email',
          password: '123'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('returns 409 when registering a duplicate email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!'
      });

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Jane Duplicate',
        email: 'JANE@example.com',
        password: 'Password123!'
      });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/exists/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!'
      });
    });

    it('logs in with valid credentials and returns 200 with JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('jane@example.com');
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'WrongPassword!'
      });

      expect(res.status).toBe(401);
    });
  });
});
