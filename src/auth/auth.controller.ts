import {
  type AccessTokenResult,
  CurrentUser,
  Public,
  TokenService,
} from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { type PublicUser, UsersService } from '../users/users.service.js';
import { type SignInDto, signInSchema } from './auth.schemas.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body({ schema: signInSchema }) input: SignInDto,
  ): Promise<AccessTokenResult> {
    const user = await this.usersService.verifyPassword(
      input.email,
      input.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.tokenService.issue(user.id);
  }

  @Get('me')
  me(@CurrentUser() user: PublicUser): PublicUser {
    return user;
  }
}
