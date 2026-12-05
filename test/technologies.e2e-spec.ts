import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { Prisma } from './../src/generated/prisma/client.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { technologySchema } from './../src/technologies/technology.schemas.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: '7.10.1',
  });

describe('Technologies (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    owner = await signInAsOwner(app);

    const prisma = app.get(PrismaService);
    await prisma.technology.deleteMany();
    await prisma.technology.createMany({
      data: [{ name: 'PostgreSQL' }, { name: 'NestJS' }],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists the technologies in alphabetical order', async () => {
    const response = await owner.get('/technologies').expect(200);

    expect(
      response.body.map((technology: { name: string }) => technology.name),
    ).toEqual(['NestJS', 'PostgreSQL']);
  });

  it('answers what the document describes', async () => {
    const response = await owner.get('/technologies').expect(200);

    expect(() => technologySchema.array().parse(response.body)).not.toThrow();
  });

  it('creates a technology', async () => {
    const response = await owner
      .post('/technologies')
      .send({ name: ' Docker ' })
      .expect(201);

    expect(response.body.name).toBe('Docker');
    expect(response.headers.location).toBe(`/technologies/${response.body.id}`);
  });

  it('responds 409 for a name that differs only in case', async () => {
    const response = await owner
      .post('/technologies')
      .send({ name: 'nestjs' })
      .expect(409);

    expect(response.body.message).toBe('Technology NestJS already exists');
  });

  it('rejects an empty name', async () => {
    await owner.post('/technologies').send({ name: '   ' }).expect(400);
  });

  it('responds 409 when the database refuses a repeated name', async () => {
    const prisma = app.get(PrismaService);
    vi.spyOn(prisma.technology, 'create').mockRejectedValueOnce(
      prismaError('P2002'),
    );

    const response = await owner
      .post('/technologies')
      .send({ name: 'Docker' })
      .expect(409);

    expect(response.body.message).toBe(
      'A record with the same unique value already exists',
    );
  });

  it('responds 404 when the record is gone before the removal', async () => {
    const prisma = app.get(PrismaService);
    const docker = await prisma.technology.create({ data: { name: 'Docker' } });
    vi.spyOn(prisma.technology, 'delete').mockRejectedValueOnce(
      prismaError('P2025'),
    );

    await owner.delete(`/technologies/${docker.id}`).expect(404);
  });
});
