import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const projects = [
  {
    id: 'dafc2486-6bc4-4734-aa49-c300dc4c38de',
    slug: 'api-de-tarefas',
    title: 'API de Tarefas',
    summary: 'Uma API REST de lista de tarefas, com testes.',
    published: true,
  },
  {
    id: 'b444b5fa-3370-4a0c-87e7-adef1ad71b27',
    slug: 'vitrine-dev',
    title: 'Vitrine Dev',
  },
];

for (const project of projects) {
  await prisma.project.upsert({
    where: { id: project.id },
    update: {},
    create: project,
  });
}

console.log(`Seed: ${projects.length} projects.`);
await prisma.$disconnect();
