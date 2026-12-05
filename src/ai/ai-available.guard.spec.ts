import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { AiAvailableGuard } from './ai-available.guard.js';

function guardWith(aiModel: string) {
  const config = { get: () => aiModel } as unknown as ConfigService<Env, true>;
  return new AiAvailableGuard(config);
}

describe('AiAvailableGuard', () => {
  it('lets the request through when there is a model', () => {
    expect(guardWith('qwen3:1.7b').canActivate()).toBe(true);
  });

  it('answers 503 when the AI is turned off (RN09)', () => {
    expect(() => guardWith('off').canActivate()).toThrow(
      new ServiceUnavailableException('AI is turned off on this server'),
    );
  });
});
