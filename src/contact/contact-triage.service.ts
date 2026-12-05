import { AiError, AiService } from '@nestjs/ai';
import { Injectable, Logger } from '@nestjs/common';
import {
  type ContactTriage,
  contactTriageSchema,
} from './contact-triage.schemas.js';

const instructions = [
  'Você classifica as mensagens deixadas no formulário de contato do portfólio de um desenvolvedor.',
  'Escolha a categoria pela intenção de quem escreveu, seguindo a definição de cada uma.',
  'Responda só com o objeto pedido.',
].join(' ');

@Injectable()
export class ContactTriageService {
  private readonly logger = new Logger(ContactTriageService.name);

  constructor(private readonly ai: AiService) {}

  // null: the message stays unclassified, and the owner reads it anyway.
  async classify(text: string): Promise<ContactTriage | null> {
    try {
      const { object } = await this.ai.generateObject({
        label: 'contact-triage',
        schema: contactTriageSchema,
        schemaName: 'ContactTriage',
        instructions,
        prompt: text,
      });
      return object;
    } catch (error) {
      if (error instanceof AiError) {
        // RN09 and RN10: a failure of the model never loses the message.
        this.logger.warn(`Message left unclassified: ${error.message}`);
        return null;
      }
      throw error;
    }
  }
}
