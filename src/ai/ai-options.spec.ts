import { FakeEmbeddingModel, FakeModel } from '@nestjs/ai/testing';
import type { ConfigService } from '@nestjs/config';
import type { EmbeddingModel, LanguageModel } from 'ai';
import type { Env } from '../config/env.js';
import { createAiOptions } from './ai-options.js';

function configWith(aiModel: string) {
  const values: Partial<Env> = {
    AI_MODEL: aiModel,
    AI_EMBEDDING_MODEL: 'embeddinggemma',
    AI_ASSISTANT_MODEL: 'qwen3:4b-instruct',
    AI_TIMEOUT_SECONDS: 45,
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

function embeddingModel(aiModel: string) {
  return createAiOptions(configWith(aiModel)).embeddingModels
    ?.default as Exclude<EmbeddingModel, string>;
}

describe('createAiOptions', () => {
  it('uses the fake model for "fake"', () => {
    expect(defaultModel('fake')).toBeInstanceOf(FakeModel);
  });

  it('keeps the fake model when the AI is turned off', () => {
    expect(defaultModel('off')).toBeInstanceOf(FakeModel);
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

  it('gives up after AI_TIMEOUT_SECONDS, with one more attempt (RN09)', () => {
    const { defaults } = createAiOptions(configWith('qwen3:1.7b'));

    expect(defaults).toMatchObject({ timeout: '45s', retry: { attempts: 2 } });
  });

  it('uses the fake embedding model for "fake" and "off"', () => {
    expect(embeddingModel('fake')).toBeInstanceOf(FakeEmbeddingModel);
    expect(embeddingModel('off')).toBeInstanceOf(FakeEmbeddingModel);
  });

  it('uses the Ollama embedding model named in AI_EMBEDDING_MODEL', () => {
    const model = embeddingModel('qwen3:1.7b');

    expect(model.provider).toBe('ollama.embedding');
    expect(model.modelId).toBe('embeddinggemma');
  });

  it('names the assistant model apart, from AI_ASSISTANT_MODEL', () => {
    const { models } = createAiOptions(configWith('qwen3:1.7b'));
    const assistant = models?.assistant as Exclude<LanguageModel, string>;

    expect(assistant.modelId).toBe('qwen3:4b-instruct');
    expect(defaultModel('qwen3:1.7b').modelId).toBe('qwen3:1.7b');
  });

  it('uses the fake model for the assistant too with "fake"', () => {
    expect(
      createAiOptions(configWith('fake')).models?.assistant,
    ).toBeInstanceOf(FakeModel);
  });

  it('gives the embeddings the same timeout and retry (RN09)', () => {
    const { embeddingDefaults } = createAiOptions(configWith('qwen3:1.7b'));

    expect(embeddingDefaults).toEqual({
      timeout: '45s',
      retry: { attempts: 2 },
    });
  });
});
