import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export type PublicUser = Omit<User, 'passwordHash'>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(email: string, password: string): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.prisma.user.create({
      data: { email, passwordHash },
      omit: { passwordHash: true },
    });
  }

  /** Creates the owner, or sets a new password if the email is already there (D49). */
  async saveOwner(email: string, password: string): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash },
      omit: { passwordHash: true },
    });
  }

  findById(id: string): Promise<PublicUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      omit: { passwordHash: true },
    });
  }

  /** The user, or `null` for a wrong email or password. */
  async verifyPassword(
    email: string,
    password: string,
  ): Promise<PublicUser | null> {
    const found = await this.prisma.user.findUnique({ where: { email } });
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found) {
      return null;
    }
    const { passwordHash: _, ...user } = found;
    return user;
  }
}
