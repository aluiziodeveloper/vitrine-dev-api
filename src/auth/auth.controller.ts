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
import { ApiOkResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiError, ApiOwner } from '../common/api-docs.js';
import { type PublicUser, UsersService } from '../users/users.service.js';
import {
  accessTokenSchema,
  type SignInDto,
  signInSchema,
  userSchema,
} from './auth.schemas.js';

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
  @ApiOkResponse({ standardSchema: accessTokenSchema })
  @ApiError(401, 'E-mail ou senha errados')
  @ApiError(429, 'Mais de 5 tentativas no mesmo minuto')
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
  @ApiOwner()
  @ApiOkResponse({ standardSchema: userSchema })
  me(@CurrentUser() user: PublicUser): PublicUser {
    return user;
  }
}
