import { AiService } from '@nestjs/ai';
import { Injectable } from '@nestjs/common';

export interface AiStatus {
  provider: string;
  model: string;
  answer: string;
  ms: number;
}

@Injectable()
export class AiStatusService {
  constructor(private readonly ai: AiService) {}

  async check(): Promise<AiStatus> {
    const startedAt = performance.now();
    const { text, model } = await this.ai.generateText({
      label: 'ai-status',
      prompt: 'Responda apenas com a palavra ok.',
    });
    return {
      provider: model.provider,
      model: model.modelId,
      answer: text.trim(),
      ms: Math.round(performance.now() - startedAt),
    };
  }
}
