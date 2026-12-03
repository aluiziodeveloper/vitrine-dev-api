import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('Technologies (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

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
    const response = await request(app.getHttpServer())
      .get('/technologies')
      .expect(200);

    expect(
      response.body.map((technology: { name: string }) => technology.name),
    ).toEqual(['NestJS', 'PostgreSQL']);
  });

  it('creates a technology', async () => {
    const response = await request(app.getHttpServer())
      .post('/technologies')
      .send({ name: ' Docker ' })
      .expect(201);

    expect(response.body.name).toBe('Docker');
    expect(response.headers.location).toBe(`/technologies/${response.body.id}`);
  });

  it('responds 409 for a name that differs only in case', async () => {
    const response = await request(app.getHttpServer())
      .post('/technologies')
      .send({ name: 'nestjs' })
      .expect(409);

    expect(response.body.message).toBe('Technology NestJS already exists');
  });

  it('rejects an empty name', async () => {
    await request(app.getHttpServer())
      .post('/technologies')
      .send({ name: '   ' })
      .expect(400);
  });
});
