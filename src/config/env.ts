import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  // Where the site runs: only this origin may read the API from a browser.
  CORS_ORIGIN: z.url().transform((url) => new URL(url).origin),
  // "fake" for the fake model, "off" to turn the AI off, or the name of a model in Ollama (qwen3:1.7b).
  AI_MODEL: z.string().trim().min(1).default('fake'),
  // The model that turns text into vectors (module 12). With AI_MODEL fake or off, a fake one.
  AI_EMBEDDING_MODEL: z.string().trim().min(1).default('embeddinggemma'),
  // The model of the portfolio assistant (module 12): a 4B one, which does not make things up.
  AI_ASSISTANT_MODEL: z.string().trim().min(1).default('qwen3:4b-instruct'),
  AI_TIMEOUT_SECONDS: z.coerce.number().int().positive().default(60),
  OLLAMA_URL: z.url().default('http://localhost:11434/v1'),
  // How many proxies stand in front of the API (1 behind the Caddy of compose.prod.yaml). 0: none, as on your machine.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
