import { AiConfigurationError, AiModelError, AiOutputError } from '@nestjs/ai';
import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { aiErrorToHttpException } from './ai-errors.js';

describe('aiErrorToHttpException', () => {
  it('turns an answer outside the schema into 502 (RN10)', () => {
    const http = aiErrorToHttpException(
      new AiOutputError('does not match the schema', '{"projeto":"API"}'),
    );

    expect(http).toBeInstanceOf(BadGatewayException);
    expect(http?.message).toBe(
      'The AI answer did not match the expected format; try again',
    );
  });

  it('turns a model that failed every attempt into 503 (RN09)', () => {
    const http = aiErrorToHttpException(new AiModelError([]));

    expect(http).toBeInstanceOf(ServiceUnavailableException);
    expect(http?.message).toBe(
      'The AI model is not available right now; try again later',
    );
  });

  it('leaves the other errors alone', () => {
    expect(
      aiErrorToHttpException(new AiConfigurationError('unknown model')),
    ).toBeUndefined();
  });
});
