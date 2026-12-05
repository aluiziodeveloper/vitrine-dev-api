import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { AiModuleOptions } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { fakeObjects } from './fake-answers.js';

export function createAiOptions(
  config: ConfigService<Env, true>,
): AiModuleOptions {
  const modelName = config.get('AI_MODEL', { infer: true });
  if (modelName === 'fake') {
    return { models: { default: createFakeModel() } };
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

// A call that asks for an object gets the one in fake-answers.ts; any other, "ok".
function createFakeModel(): FakeModel {
  return new FakeModel((call) => {
    const format = call.options.responseFormat;
    const schemaName = format?.type === 'json' ? format.name : undefined;
    return schemaName ? { object: fakeObjects[schemaName] } : 'ok';
  });
}
