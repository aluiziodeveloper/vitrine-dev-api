import { AiModule } from '@nestjs/ai';
import { type FakeAnswer, FakeModel } from '@nestjs/ai/testing';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { PortfolioTools } from '../search/portfolio-tools.js';
import { SearchService } from '../search/search.service.js';
import {
  AGENT_MAX_OUTPUT_TOKENS,
  AGENT_MAX_STEPS,
  JobMatchAgent,
} from './job-match-agent.js';
import type { AgentJobMatch } from './job-match.schemas.js';

const TASKS_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';

const answer: AgentJobMatch = {
  evidence: [
    { requirement: 'NestJS', slug: 'api-de-tarefas', reason: 'Usa NestJS.' },
  ],
  missing: ['Kubernetes'],
  fit: 50,
  summary: 'Metade da vaga.',
};

describe('JobMatchAgent', () => {
  let agent: JobMatchAgent;
  let model: FakeModel;
  let searched: string[];

  // The agent with the real tools, over a fake search and a fake database.
  async function createAgent(answers: FakeAnswer[]) {
    model = new FakeModel(answers);
    searched = [];
    const prisma = new FakePrismaService();
    const createdAt = new Date('2026-01-01T00:00:00Z');
    prisma.projects = [
      {
        id: TASKS_ID,
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        summary: 'Uma API REST de lista de tarefas, com testes.',
        description: null,
        published: true,
        featuredAt: null,
        createdAt,
        updatedAt: createdAt,
      },
    ];
    const module = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          models: { default: new FakeModel(() => 'ok'), assistant: model },
        }),
      ],
      providers: [
        JobMatchAgent,
        PortfolioTools,
        // The AiAvailableGuard of search-projects reads it.
        {
          provide: ConfigService,
          useValue: new ConfigService({ AI_MODEL: 'fake' }),
        },
        { provide: PrismaService, useValue: prisma },
        {
          provide: SearchService,
          useValue: {
            search: async (text: string) => {
              searched.push(text);
              return [
                {
                  slug: 'api-de-tarefas',
                  title: 'API de Tarefas',
                  distance: 0.4,
                },
              ];
            },
          },
        },
      ],
    }).compile();
    await module.init();
    agent = module.get(JobMatchAgent);
  }

  it('lets the model research with the tools, then answer from what they returned', async () => {
    await createAgent([
      { toolCalls: [{ name: 'search-projects', input: { query: 'NestJS' } }] },
      'Achei a API de Tarefas.',
      { object: answer },
    ]);

    const run = await agent.analyze('Vaga: NestJS e Kubernetes.');

    expect(searched).toEqual(['NestJS']);
    expect(run.toolCalls).toEqual([
      { name: 'search-projects', input: { query: 'NestJS' } },
    ]);
    expect(run.returnedSlugs).toEqual(['api-de-tarefas']);
    expect(run.match).toEqual(answer);
    expect(run.steps).toBe(3);
    // The answer call gets what the tools returned, and no tools.
    expect(model.calls[2].tools).toEqual([]);
    expect(model.calls[2].lastUserMessage).toContain('"slug":"api-de-tarefas"');
    expect(model.calls[2].lastUserMessage).toContain(
      'Notas da pesquisa: Achei a API de Tarefas.',
    );
  });

  it('caps the output of every model call', async () => {
    await createAgent([
      'Nada a pesquisar.',
      { object: { ...answer, evidence: [] } },
    ]);

    const run = await agent.analyze('Vaga: NestJS.');

    expect(model.calls[0].options.maxOutputTokens).toBe(
      AGENT_MAX_OUTPUT_TOKENS,
    );
    expect(model.calls[1].options.maxOutputTokens).toBe(
      AGENT_MAX_OUTPUT_TOKENS,
    );
    expect(model.calls[1].lastUserMessage).toContain(
      'Projetos que as ferramentas devolveram (JSON):\n(nenhum)',
    );
    expect(run.returnedSlugs).toEqual([]);
  });

  it('stops the research after the last step, even if the model asks for more', async () => {
    const searchAgain: FakeAnswer = {
      toolCalls: [{ name: 'search-projects', input: { query: 'NestJS' } }],
    };
    await createAgent([
      ...Array.from({ length: AGENT_MAX_STEPS }, () => searchAgain),
      { object: answer },
    ]);

    const run = await agent.analyze('Vaga: NestJS.');

    expect(searched).toHaveLength(AGENT_MAX_STEPS);
    expect(run.steps).toBe(AGENT_MAX_STEPS + 1);
  });
});
