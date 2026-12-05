import { AiService } from '@nestjs/ai';
import { Injectable } from '@nestjs/common';
import {
  type ProjectDraft,
  projectDraftSchema,
} from './project-draft.schemas.js';

const instructions = [
  'Você ajuda um desenvolvedor iniciante a descrever os projetos do portfólio dele.',
  'Escreva em português do Brasil, com tom profissional e sem exageros.',
  'Use só o que as anotações dizem.',
].join(' ');

@Injectable()
export class ProjectDraftService {
  constructor(private readonly ai: AiService) {}

  async draft(notes: string): Promise<ProjectDraft> {
    const { object } = await this.ai.generateObject({
      label: 'project-draft',
      schema: projectDraftSchema,
      schemaName: 'ProjectDraft',
      instructions,
      prompt: notes,
    });
    return object;
  }
}
