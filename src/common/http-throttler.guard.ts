import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * The rate limit of the API, for HTTP only. An agent function (context type
 * 'ai') has no request: the guard would read the tool's input as one, with no
 * IP, and every tool call of every visitor would share a single limit.
 */
@Injectable()
export class HttpThrottlerGuard extends ThrottlerGuard {
  protected override async shouldSkip(
    context: ExecutionContext,
  ): Promise<boolean> {
    return context.getType<string>() !== 'http';
  }
}
