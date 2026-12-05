import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { AiModuleOptions } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

export function createAiOptions(
  config: ConfigService<Env, true>,
): AiModuleOptions {
  const modelName = config.get('AI_MODEL', { infer: true });
  if (modelName === 'fake') {
    return { models: { default: new FakeModel(() => 'ok') } };
  }

  const ollama = createOpenAICompatible({
    name: 'ollama',
    baseURL: config.get('OLLAMA_URL', { infer: true }),
    // Sends the JSON Schema of the answer to Ollama, which makes the model follow it.
    supportsStructuredOutputs: true,
  });
  return {
    models: { default: ollama(modelName) },
    defaults: {
      temperature: 0.2,
      // Without this, qwen3 "thinks" before answering: slower, and sometimes it loops.
      providerOptions: { ollama: { reasoningEffort: 'none' } },
    },
  };
}
