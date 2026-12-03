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

  it('blocks the sixth try within a minute (rnf03)', async () => {
    const wrong = { ...owner, password: 'outra senha qualquer' };
    for (let attempt = 1; attempt <= 5; attempt++) {
      await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send(wrong)
        .expect(401);
    }

    const response = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send(owner)
      .expect(429);

    expect(response.headers['retry-after']).toMatch(/^\d+$/);
    expect(response.body.message).toBe('Too many requests, try again later');
  });

  describe('GET /auth/me', () => {
    it('returns the signed-in owner, without the hash', async () => {
      const signedIn = await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send(owner)
        .expect(200);

      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .auth(signedIn.body.accessToken, { type: 'bearer' })
        .expect(200);

      expect(response.body).toEqual({
        id: expect.any(String),
        email: owner.email,
        createdAt: expect.any(String),
      });
    });

    it('refuses a request without a token', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });
  });

  describe('the owner routes (rn06)', () => {
    async function signIn() {
      const response = await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send(owner)
        .expect(200);
      return response.body.accessToken as string;
    }

    it('refuses a request without a token', async () => {
      const response = await request(app.getHttpServer())
        .get('/projects')
        .expect(401);

      expect(response.headers['www-authenticate']).toBe('Bearer realm="api"');
    });

    it('accepts the token from the sign-in', async () => {
      const token = await signIn();

      await request(app.getHttpServer())
        .get('/projects')
        .auth(token, { type: 'bearer' })
        .expect(200);
    });

    it('refuses a token whose payload was changed', async () => {
      const [header, payload, signature] = (await signIn()).split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
      const longer = Buffer.from(
        JSON.stringify({ ...claims, exp: claims.exp + 86_400 }),
      ).toString('base64url');

      await request(app.getHttpServer())
        .get('/projects')
        .auth(`${header}.${longer}.${signature}`, { type: 'bearer' })
        .expect(401);
    });

    it('refuses the token of an owner that no longer exists', async () => {
      const token = await signIn();
      await app.get(PrismaService).user.deleteMany();

      await request(app.getHttpServer())
        .get('/projects')
        .auth(token, { type: 'bearer' })
        .expect(401);
    });
  });
});
