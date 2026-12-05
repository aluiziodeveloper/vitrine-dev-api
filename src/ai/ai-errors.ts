import { type AiError, AiOutputError } from '@nestjs/ai';
import { BadGatewayException, type HttpException } from '@nestjs/common';

export function aiErrorToHttpException(
  error: AiError,
): HttpException | undefined {
  if (error instanceof AiOutputError) {
    // RN10: an answer outside the schema is thrown away.
    return new BadGatewayException(
      'The AI answer did not match the expected format; try again',
    );
  }
  return undefined;
}
