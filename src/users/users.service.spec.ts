import { PasswordHasher } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { UsersService } from './users.service.js';

const EMAIL = 'dono@exemplo.com';
const PASSWORD = 'uma senha bem comprida';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: FakePrismaService;

  beforeEach(async () => {
    prisma = new FakePrismaService();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordHasher, useValue: new PasswordHasher({ logN: 10 }) },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('stores a hash, never the password (rn07)', async () => {
    const user = await service.create(EMAIL, PASSWORD);

    expect(user).not.toHaveProperty('passwordHash');
    expect(prisma.users[0].passwordHash).toMatch(/^\$scrypt\$/);
    expect(prisma.users[0].passwordHash).not.toContain(PASSWORD);
  });

  it('finds the user with the right password', async () => {
    const created = await service.create(EMAIL, PASSWORD);

    expect(await service.verifyPassword(EMAIL, PASSWORD)).toEqual(created);
  });

  it('refuses a wrong password', async () => {
    await service.create(EMAIL, PASSWORD);

    expect(
      await service.verifyPassword(EMAIL, 'outra senha qualquer'),
    ).toBeNull();
  });

  it('finds a user by id, without the hash', async () => {
    const created = await service.create(EMAIL, PASSWORD);

    expect(await service.findById(created.id)).toEqual(created);
  });

  it('refuses an unknown email', async () => {
    expect(await service.verifyPassword(EMAIL, PASSWORD)).toBeNull();
  });

  it('saves the owner: creates it, then sets a new password', async () => {
    const created = await service.saveOwner(EMAIL, PASSWORD);
    const saved = await service.saveOwner(EMAIL, 'a nova senha do dono');

    expect(saved).toEqual(created);
    expect(saved).not.toHaveProperty('passwordHash');
    expect(prisma.users).toHaveLength(1);
    expect(await service.verifyPassword(EMAIL, PASSWORD)).toBeNull();
    expect(await service.verifyPassword(EMAIL, 'a nova senha do dono')).toEqual(
      created,
    );
  });
});
