import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app';
import { createTestPrismaClient, resetDatabase } from '../helpers/testDb';
import { IClock } from '../../src/domain/ports/IClock';

class MutableClock implements IClock {
  constructor(public current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
}

describe('Bookings API Integration', () => {
  let prisma: PrismaClient;
  let clock: MutableClock;
  let app: ReturnType<typeof createApp>;
  let aliceToken: string;
  let bobToken: string;
  let futureEventId: string;
  let pastEventId: string;

  beforeAll(() => {
    prisma = createTestPrismaClient();
    clock = new MutableClock(new Date('2026-12-12T10:00:00Z'));
    app = createApp({
      prisma,
      jwtSecret: 'test-jwt-secret-key',
      clock
    });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    clock.current = new Date('2026-12-12T10:00:00Z');

    const passwordHash = await bcrypt.hash('Password123!', 4);
    await prisma.user.create({
      data: {
        name: 'Admin',
        email: 'admin@test.com',
        passwordHash,
        role: 'ADMIN'
      }
    });

    const aliceRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@test.com',
      password: 'Password123!'
    });
    aliceToken = aliceRes.body.token;

    const bobRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@test.com',
      password: 'Password123!'
    });
    bobToken = bobRes.body.token;

    const futureEvent = await prisma.event.create({
      data: {
        eventCode: 'BKG-1',
        name: 'Live Jazz',
        venue: 'City Hall',
        category: 'concert',
        dateTime: new Date('2026-12-20T19:00:00Z'),
        ticketPrice: 50,
        seatsAvailable: 4
      }
    });
    futureEventId = futureEvent.id;

    const pastEvent = await prisma.event.create({
      data: {
        eventCode: 'BKG-PAST',
        name: 'Past Concert',
        venue: 'Old Club',
        category: 'concert',
        dateTime: new Date('2026-12-11T19:00:00Z'),
        ticketPrice: 25,
        seatsAvailable: 10
      }
    });
    pastEventId = pastEvent.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('books tickets, calculates totalPrice, decreases seatsAvailable, and lists in /api/bookings/me', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.tickets).toBe(2);
    expect(bookRes.body.totalPrice).toBe(100);
    expect(bookRes.body.status).toBe('CONFIRMED');

    const eventAfter = await prisma.event.findUnique({ where: { id: futureEventId } });
    expect(eventAfter?.seatsAvailable).toBe(2);

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body).toHaveLength(1);
    expect(myBookings.body[0].event.eventCode).toBe('BKG-1');

    const bobBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobBookings.status).toBe(200);
    expect(bobBookings.body).toHaveLength(0);
  });

  it('rejects invalid ticket counts, over-capacity bookings, and past events without mutating seats', async () => {
    const zeroRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 0 });
    expect(zeroRes.status).toBe(400);

    const fractionalRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1.5 });
    expect(fractionalRes.status).toBe(400);

    const tooManyRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 5 });
    expect(tooManyRes.status).toBe(409);

    const pastRes = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(400);

    const futureAfter = await prisma.event.findUnique({ where: { id: futureEventId } });
    const pastAfter = await prisma.event.findUnique({ where: { id: pastEventId } });
    expect(futureAfter?.seatsAvailable).toBe(4);
    expect(pastAfter?.seatsAvailable).toBe(10);
  });

  it('prevents overselling when concurrent booking requests race for the last seats', async () => {
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 }),
      request(app)
        .post(`/api/events/${futureEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 3 })
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventAfter = await prisma.event.findUnique({ where: { id: futureEventId } });
    expect(eventAfter?.seatsAvailable).toBe(1);
  });

  it('enforces owner-only, pre-start, single cancellation and restores seats', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.id;

    // Non-owner cannot cancel
    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobCancel.status).toBe(403);

    // Owner cancels cleanly
    const aliceCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceCancel.status).toBe(200);
    expect(aliceCancel.body.status).toBe('CANCELLED');

    const eventAfterCancel = await prisma.event.findUnique({ where: { id: futureEventId } });
    expect(eventAfterCancel?.seatsAvailable).toBe(4);

    // Cannot cancel twice
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(secondCancel.status).toBe(409);

    // Cannot cancel after event has started
    const lateBooking = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    clock.current = new Date('2026-12-20T19:00:00Z');

    const postStartCancel = await request(app)
      .post(`/api/bookings/${lateBooking.body.id}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(postStartCancel.status).toBe(400);
  });
});
