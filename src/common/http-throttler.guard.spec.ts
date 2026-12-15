import type { ExecutionContext } from '@nestjs/common';
import { HttpThrottlerGuard } from './http-throttler.guard.js';

// shouldSkip is protected: the test reaches it the way a subclass would.
class ExposedGuard extends HttpThrottlerGuard {
  skips(context: ExecutionContext) {
    return this.shouldSkip(context);
  }
}

function contextOf(type: string) {
  return { getType: () => type } as unknown as ExecutionContext;
}

describe('HttpThrottlerGuard', () => {
  const guard = new ExposedGuard(
    { throttlers: [{ ttl: 60_000, limit: 100 }] },
    // The storage and the reflector are not reached by shouldSkip.
    {} as never,
    {} as never,
  );

  it('limits HTTP requests', async () => {
    await expect(guard.skips(contextOf('http'))).resolves.toBe(false);
  });

  it('skips agent functions, which have no request', async () => {
    await expect(guard.skips(contextOf('ai'))).resolves.toBe(true);
  });
});
