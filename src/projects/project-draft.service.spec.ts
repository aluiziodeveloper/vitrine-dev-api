import { AiModule, AiOutputError } from '@nestjs/ai';
import { type FakeAnswer, FakeModel } from '@nestjs/ai/testing';
import { Test, TestingModule } from '@nestjs/testing';
import type { ProjectDraft } from './project-draft.schemas.js';
import { ProjectDraftService } from './project-draft.service.js';

const notes = 'api de tarefas com nestjs e postgres. falta o filtro por data.';

const draft: ProjectDraft = {
  title: 'API de Tarefas',
  summary: 'API de lista de tarefas com login.',
  description: 'Uma API de lista de tarefas feita com NestJS e PostgreSQL.',
  technologies: ['NestJS', 'PostgreSQL'],
};

describe('ProjectDraftService', () => {
  let service: ProjectDraftService;
  let model: FakeModel;
  let answer: FakeAnswer;

  beforeEach(async () => {
    answer = { object: draft };
    model = new FakeModel(() => answer);
    const module: TestingModule = await Test.createTestingModule({
      imports: [AiModule.forRoot({ models: { default: model } })],
      providers: [ProjectDraftService],
    }).compile();

    service = module.get<ProjectDraftService>(ProjectDraftService);
  });

  it('sends the notes as the prompt', async () => {
    await service.draft(notes);

    expect(model.lastCall?.lastUserMessage).toBe(notes);
  });

  it('tells the model to use only what the notes say', async () => {
    await service.draft(notes);

    expect(model.lastCall?.instructions).toContain(
      'Use só o que as anotações dizem.',
    );
  });

  it('sends the schema of the answer', async () => {
    await service.draft(notes);

    expect(model.lastCall?.options.responseFormat).toMatchObject({
      type: 'json',
      name: 'ProjectDraft',
      schema: { required: ['title', 'description', 'summary', 'technologies'] },
    });
  });

  it('returns the draft the model wrote', async () => {
    await expect(service.draft(notes)).resolves.toEqual(draft);
  });

  it('throws away an answer outside the schema (RN10)', async () => {
    answer = { object: { projeto: 'API de Tarefas' } };

    await expect(service.draft(notes)).rejects.toThrow(AiOutputError);
  });
});
