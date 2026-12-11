import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret-change-in-production';
const prisma = new PrismaClient();

const app = createApp({ prisma, jwtSecret });

app.listen(port, () => {
  console.log(`Event Ticket Booking API running on http://localhost:${port}`);
});
