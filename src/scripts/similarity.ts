// Usage, after npm run build:
//   node dist/scripts/similarity.js "a question" "a text" "another text" ...
// Prints how far each text is from the question, the closest first.
import { AiModule } from '@nestjs/ai';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { createAiOptions } from '../ai/ai-options.js';
import { type Env, validateEnv } from '../config/env.js';
import { cosineDistance } from '../search/cosine-distance.js';
import { EmbeddingsService } from '../search/embeddings.service.js';
import { SearchModule } from '../search/search.module.js';

// Only what the script needs: the configuration and the model, no HTTP and no database.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    AiModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: createAiOptions,
    }),
    SearchModule,
  ],
})
class SimilarityModule {}

const [query, ...texts] = process.argv.slice(2);
if (!query || texts.length === 0) {
  console.error('Usage: node dist/scripts/similarity.js "question" "text" ...');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(SimilarityModule, {
  logger: ['error', 'warn'],
});
const embeddings = app.get(EmbeddingsService);
const config = app.get<ConfigService<Env, true>>(ConfigService);

const queryVector = await embeddings.embedQuery(query);
const textVectors = await embeddings.embedDocuments(texts);
const results = texts
  .map((text, i) => ({
    text,
    distance: cosineDistance(queryVector, textVectors[i]),
  }))
  .sort((a, b) => a.distance - b.distance);

const aiModel = config.get('AI_MODEL', { infer: true });
const model = ['fake', 'off'].includes(aiModel)
  ? 'fake (words, not meaning)'
  : config.get('AI_EMBEDDING_MODEL', { infer: true });
console.log(`Embedding model: ${model} (${queryVector.length} dimensions)`);
console.log(`Question: ${query}`);
for (const { text, distance } of results) {
  console.log(`  ${distance.toFixed(3)}  ${text}`);
}
await app.close();
