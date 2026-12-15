import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { portfolioProjects } from './seed-portfolio.js';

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
    technologies: ['NestJS', 'PostgreSQL'],
  },
  {
    id: 'b444b5fa-3370-4a0c-87e7-adef1ad71b27',
    slug: 'vitrine-dev',
    title: 'Vitrine Dev',
    technologies: [],
  },
  ...portfolioProjects,
];

const technologies = [...new Set(projects.flatMap((p) => p.technologies))];

for (const name of technologies) {
  await prisma.technology.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

for (const { technologies, ...project } of projects) {
  const connect = technologies.map((name) => ({ name }));
  await prisma.project.upsert({
    where: { slug: project.slug },
    update: { technologies: { connect } },
    create: { ...project, technologies: { connect } },
  });
}

console.log(
  `Seed: ${technologies.length} technologies, ${projects.length} projects.`,
);

const { OWNER_EMAIL, OWNER_PASSWORD } = process.env;
if (!OWNER_EMAIL || !OWNER_PASSWORD) {
  console.log('Seed: OWNER_EMAIL or OWNER_PASSWORD not set, no owner.');
} else if (OWNER_PASSWORD.length < 12) {
  throw new Error('OWNER_PASSWORD needs at least 12 characters');
} else {
  const passwordHash = await new PasswordHasher().hash(OWNER_PASSWORD);
  await prisma.user.upsert({
    where: { email: OWNER_EMAIL },
    update: { passwordHash },
    create: { email: OWNER_EMAIL, passwordHash },
  });
  console.log(`Seed: owner ${OWNER_EMAIL}.`);
}
await prisma.$disconnect();
