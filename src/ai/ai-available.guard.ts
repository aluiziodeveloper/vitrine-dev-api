import {
  type CanActivate,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

// RN09: with AI_MODEL=off, the AI routes answer 503 before calling any model.
@Injectable()
export class AiAvailableGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(): boolean {
    if (this.config.get('AI_MODEL', { infer: true }) === 'off') {
      throw new ServiceUnavailableException('AI is turned off on this server');
    }
    return true;
  }
}
