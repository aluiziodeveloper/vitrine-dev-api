import { type ExecutionContext, Injectable } from '@nestjs/common';
import { McpExecutionContext } from '@nestjs/mcp';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * The rate limit of the API, for whatever comes over HTTP: the routes and the
 * MCP tool calls. An agent function (context type 'ai') has no request: the
 * guard would read the tool's input as one, with no IP, and every tool call of
 * every visitor would share a single limit. Over stdio there is no request either.
 */
@Injectable()
export class HttpThrottlerGuard extends ThrottlerGuard {
  protected override async shouldSkip(
    context: ExecutionContext,
  ): Promise<boolean> {
    const type = context.getType<string>();
    if (type === 'mcp') {
      return !McpExecutionContext.create(context).getRequest();
    }
    return type !== 'http';
  }

  // An MCP tool call carries the HTTP request in its context, and no response:
  // the limit is counted by the visitor's IP, with no headers to send.
  protected override getRequestResponse(context: ExecutionContext) {
    if (context.getType<string>() === 'mcp') {
      const req = McpExecutionContext.create(context).getRequest();
      return { req, res: {} };
    }
    return super.getRequestResponse(context);
  }
}
