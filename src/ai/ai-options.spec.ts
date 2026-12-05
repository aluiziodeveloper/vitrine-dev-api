import { FakeModel } from '@nestjs/ai/testing';
import type { ConfigService } from '@nestjs/config';
import type { LanguageModel } from 'ai';
import type { Env } from '../config/env.js';
import { createAiOptions } from './ai-options.js';

function configWith(aiModel: string) {
  const values: Partial<Env> = {
    AI_MODEL: aiModel,
    OLLAMA_URL: 'http://localhost:11434/v1',
  };
  return {
    get: (key: keyof Env) => values[key],
  } as ConfigService<Env, true>;
}

function defaultModel(aiModel: string) {
  return createAiOptions(configWith(aiModel)).models?.default as Exclude<
    LanguageModel,
    string
  >;
}

describe('createAiOptions', () => {
  it('uses the fake model for "fake"', () => {
    expect(defaultModel('fake')).toBeInstanceOf(FakeModel);
  });

  it('uses the Ollama model named in AI_MODEL', () => {
    const model = defaultModel('qwen3:1.7b');

    expect(model.provider).toBe('ollama.chat');
    expect(model.modelId).toBe('qwen3:1.7b');
  });

  it('turns off the reasoning of the model', () => {
    const { defaults } = createAiOptions(configWith('qwen3:1.7b'));

    expect(defaults?.providerOptions).toEqual({
      ollama: { reasoningEffort: 'none' },
    });
  });
});
