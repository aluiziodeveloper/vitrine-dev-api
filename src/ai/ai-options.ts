import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { AiModuleOptions } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { fakeObjects } from './fake-answers.js';
import { createFakeEmbeddingModel } from './fake-embeddings.js';

export function createAiOptions(
  config: ConfigService<Env, true>,
): AiModuleOptions {
  const modelName = config.get('AI_MODEL', { infer: true });
  // With "off", AiAvailableGuard answers 503 before any call reaches the model.
  if (modelName === 'fake' || modelName === 'off') {
    const fake = createFakeModel();
    return {
      models: { default: fake, assistant: fake },
      embeddingModels: { default: createFakeEmbeddingModel() },
    };
  }

  const ollama = createOpenAICompatible({
    name: 'ollama',
    baseURL: config.get('OLLAMA_URL', { infer: true }),
    // Sends the JSON Schema of the answer to Ollama, which makes the model follow it.
    supportsStructuredOutputs: true,
  });
  const timeout =
    `${config.get('AI_TIMEOUT_SECONDS', { infer: true })}s` as const;
  return {
    models: {
      default: ollama(modelName),
      // Module 12: the assistant asks for this one by name (model: 'assistant').
      assistant: ollama(config.get('AI_ASSISTANT_MODEL', { infer: true })),
    },
    // Module 12: the text becomes a vector through Ollama's /v1/embeddings.
    embeddingModels: {
      default: ollama.embeddingModel(
        config.get('AI_EMBEDDING_MODEL', { infer: true }),
      ),
    },
    defaults: {
      temperature: 0.2,
      // RN09: give up on a slow model, and try only once more.
      timeout,
      retry: { attempts: 2 },
      // Without this, qwen3 "thinks" before answering: slower, and sometimes it loops.
      providerOptions: { ollama: { reasoningEffort: 'none' } },
    },
    // The embedding calls do not inherit the defaults above: they get their own.
    embeddingDefaults: { timeout, retry: { attempts: 2 } },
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
