// Usage, once, where the API runs (in production, 14-05):
//   docker compose -f compose.prod.yaml --env-file .env.production run --rm api node dist/scripts/create-owner.js
// Creates the owner from OWNER_EMAIL and OWNER_PASSWORD. Run again, it sets the
// password again. The seed (prisma/seed.ts) stays in development: it also
// creates sample projects, and the production image does not have it.
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { AppModule } from '../app.module.js';
import { UsersService } from '../users/users.service.js';

const ownerSchema = z.object({
  OWNER_EMAIL: z.email(),
  OWNER_PASSWORD: z.string().min(12),
});

const owner = ownerSchema.safeParse(process.env);
if (!owner.success) {
  console.error(`Invalid owner:\n${z.prettifyError(owner.error)}`);
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const user = await app
  .get(UsersService)
  .saveOwner(owner.data.OWNER_EMAIL, owner.data.OWNER_PASSWORD);
console.log(`Owner ${user.email}, id ${user.id}.`);
await app.close();
