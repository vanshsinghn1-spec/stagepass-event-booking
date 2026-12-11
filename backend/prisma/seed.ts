import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@eventhub.local').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'AdminPassword123!';
  const adminName = process.env.ADMIN_NAME ?? 'System Admin';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: 'ADMIN'
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'ADMIN'
    }
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Symphony Live',
      venue: 'Royal Opera Hall, Bengaluru',
      category: 'concert',
      dateTime: daysFromNow(14, 19),
      ticketPrice: 75,
      seatsAvailable: 120
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Craft & Clean Code Summit',
      venue: 'Tech Convention Center, Pune',
      category: 'conference',
      dateTime: daysFromNow(21, 9),
      ticketPrice: 149,
      seatsAvailable: 200
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Premier City Derby Finals',
      venue: 'National Arena, Mumbai',
      category: 'sports',
      dateTime: daysFromNow(10, 18),
      ticketPrice: 55,
      seatsAvailable: 80
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Clockmaker',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(30, 20),
      ticketPrice: 40,
      seatsAvailable: 45
    }
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event
    });
  }

  console.log(`Seeded admin (${adminEmail}) and ${sampleEvents.length} sample events.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
