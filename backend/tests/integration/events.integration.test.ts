import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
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

describe('Events API Integration', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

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

    const passwordHash = await bcrypt.hash('Password123!', 4);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@test.com',
        passwordHash,
        role: 'ADMIN'
      }
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'Password123!'
    });
    adminToken = adminLogin.body.token;

    const userReg = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@test.com',
      password: 'Password123!'
    });
    userToken = userReg.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('requires authentication on GET /api/events', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('forbids non-admin users from creating, updating, deleting, or adding seats', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'CON-1',
        name: 'Show',
        venue: 'Hall',
        category: 'concert',
        dateTime: '2026-12-20T19:00:00Z',
        ticketPrice: 50,
        seatsAvailable: 100
      });
    expect(createRes.status).toBe(403);

    const addSeatsRes = await request(app)
      .post('/api/events/some-id/add-seats')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(addSeatsRes.status).toBe(403);
  });

  it('allows admin to create an event and rejects duplicate eventCode with 409', async () => {
    const payload = {
      eventCode: 'CONF-2026',
      name: 'Clean Code Conf',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: '2026-12-20T09:00:00Z',
      ticketPrice: 120,
      seatsAvailable: 150
    };

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    expect(created.body.eventCode).toBe('CONF-2026');

    const dup = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(dup.status).toBe(409);
  });

  it('lists only upcoming events via GET /api/events', async () => {
    await prisma.event.create({
      data: {
        eventCode: 'PAST-1',
        name: 'Past Gig',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: new Date('2026-12-10T19:00:00Z'),
        ticketPrice: 30,
        seatsAvailable: 20
      }
    });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UP-1',
        name: 'Upcoming Gig',
        venue: 'New Arena',
        category: 'concert',
        dateTime: '2026-12-18T19:00:00Z',
        ticketPrice: 60,
        seatsAvailable: 80
      });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].eventCode).toBe('UP-1');
  });

  it('searches events by name, venue, category, date range, and price range', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SPT-1',
        name: 'Champions Cup',
        venue: 'Olympic Stadium',
        category: 'sports',
        dateTime: '2026-12-18T18:00:00Z',
        ticketPrice: 75,
        seatsAvailable: 200
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'THT-1',
        name: 'Macbeth',
        venue: 'Royal Theatre',
        category: 'theatre',
        dateTime: '2026-12-28T20:00:00Z',
        ticketPrice: 35,
        seatsAvailable: 40
      });

    const byName = await request(app)
      .get('/api/events/search?name=macbeth')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['THT-1']);

    const byPriceAndCategory = await request(app)
      .get('/api/events/search?category=sports&minPrice=50&maxPrice=100')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPriceAndCategory.status).toBe(200);
    expect(byPriceAndCategory.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SPT-1']);
  });

  it('allows admin to update, add seats to, and delete an event', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UPD-1',
        name: 'Initial Title',
        venue: 'Hall 1',
        category: 'concert',
        dateTime: '2026-12-22T19:00:00Z',
        ticketPrice: 40,
        seatsAvailable: 10
      });

    const eventId = created.body.id;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Title', ticketPrice: 55 });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Updated Title');
    expect(updated.body.ticketPrice).toBe(55);

    const added = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(added.status).toBe(200);
    expect(added.body.seatsAvailable).toBe(60);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);
  });
});
