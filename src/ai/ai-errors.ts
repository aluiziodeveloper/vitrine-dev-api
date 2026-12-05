import { type AiError, AiModelError, AiOutputError } from '@nestjs/ai';
import {
  BadGatewayException,
  type HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';

export function aiErrorToHttpException(
  error: AiError,
): HttpException | undefined {
  if (error instanceof AiOutputError) {
    // RN10: an answer outside the schema is thrown away.
    return new BadGatewayException(
      'The AI answer did not match the expected format; try again',
    );
  }
  if (error instanceof AiModelError) {
    // RN09: a slow or stopped model does not take the API down.
    return new ServiceUnavailableException(
      'The AI model is not available right now; try again later',
    );
  }
  return undefined;
}
