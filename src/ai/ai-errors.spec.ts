import { AiConfigurationError, AiOutputError } from '@nestjs/ai';
import { BadGatewayException } from '@nestjs/common';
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

  it('leaves the other errors alone', () => {
    expect(
      aiErrorToHttpException(new AiConfigurationError('unknown model')),
    ).toBeUndefined();
  });
});
