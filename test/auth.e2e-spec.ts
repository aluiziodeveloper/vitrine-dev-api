import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { UsersService } from './../src/users/users.service.js';

const owner = { email: 'dono@exemplo.com', password: 'uma senha bem comprida' };

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    await app.get(PrismaService).user.deleteMany();
    await app.get(UsersService).create(owner.email, owner.password);
  });

  afterEach(async () => {
    await app.close();
  });

  it('signs in the owner with a token', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send(owner)
      .expect(200);

    expect(response.body).toEqual({
      accessToken: expect.stringMatching(/^[\w-]+\.[\w-]+\.[\w-]+$/),
      expiresIn: 900,
    });
  });

  it('refuses a wrong password', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ ...owner, password: 'outra senha qualquer' })
      .expect(401);

    expect(response.body.message).toBe('Invalid email or password');
  });

  it('gives the same answer for an unknown email', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ ...owner, email: 'outra@exemplo.com' })
      .expect(401);

    expect(response.body.message).toBe('Invalid email or password');
  });
});
