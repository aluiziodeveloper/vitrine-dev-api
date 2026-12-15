// Usage, after npm run build, with the database and Ollama running:
//   node dist/scripts/ask-with-tools.js "a question about the portfolio"
// Prints every step of the call: the tools the model asked for, what they
// returned, and the model's answer.
import { AiService } from '@nestjs/ai';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PortfolioTools } from '../search/portfolio-tools.js';

const question = process.argv[2];
if (!question) {
  console.error('Usage: node dist/scripts/ask-with-tools.js "question"');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const ai = app.get(AiService);

const started = performance.now();
const result = await ai.generateText({
  model: 'assistant',
  label: 'ask-with-tools',
  instructions:
    'Você responde perguntas sobre um portfólio de projetos. Use as ferramentas para consultar os projetos antes de responder. Responda em português, em até 2 frases.',
  prompt: question,
  tools: [PortfolioTools],
  maxSteps: 5,
});
const seconds = ((performance.now() - started) / 1000).toFixed(1);

result.steps.forEach((step, i) => {
  console.log(`Step ${i + 1} (${step.finishReason})`);
  for (const call of step.toolCalls) {
    console.log(`  asks ${call.toolName} ${JSON.stringify(call.input)}`);
  }
  for (const toolResult of step.toolResults) {
    if (toolResult.error !== undefined) {
      console.log(`  ${toolResult.toolName} fails: ${toolResult.error}`);
    } else {
      const output = JSON.stringify(toolResult.output);
      console.log(`  ${toolResult.toolName} returns ${output.slice(0, 300)}`);
    }
  }
  if (step.text) {
    console.log(`  says: ${step.text}`);
  }
});
console.log(`${result.steps.length} step(s) in ${seconds} s`);
await app.close();
