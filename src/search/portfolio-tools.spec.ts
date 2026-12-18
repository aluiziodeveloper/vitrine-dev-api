import { AiModule, AiService } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { PortfolioTools } from './portfolio-tools.js';
import type { SearchResult } from './search.schemas.js';
import { SearchService } from './search.service.js';

const TASKS_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const WEATHER_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const DRAFT_ID = 'c1d6f0a2-6a43-4c55-9f1e-2b7f5f0b8e11';
const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';
const TELEGRAF_ID = '01a23963-0851-7165-94c0-51bd8c34d107';

describe('PortfolioTools', () => {
  let tools: PortfolioTools;
  let ai: AiService;
  let model: FakeModel;
  let searched: string[];

  beforeEach(async () => {
    const prisma = new FakePrismaService();
    const createdAt = new Date('2026-01-01T00:00:00Z');
    const project = {
      featuredAt: null,
      published: true,
      createdAt,
      updatedAt: createdAt,
    };
    prisma.projects = [
      {
        ...project,
        id: TASKS_ID,
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        summary: 'Uma API REST de lista de tarefas, com testes.',
        description: 'Cadastro, conclusão e filtros de tarefas.',
      },
      {
        ...project,
        id: WEATHER_ID,
        slug: 'bot-de-clima',
        title: 'Bot de Previsão do Tempo',
        summary: 'Bot de Telegram que responde a previsão do tempo.',
        description: null,
      },
      {
        ...project,
        id: DRAFT_ID,
        slug: 'rascunho-secreto',
        title: 'Rascunho',
        summary: null,
        description: null,
        published: false,
      },
    ];
    prisma.technologies = [
      { id: NESTJS_ID, name: 'NestJS', createdAt },
      { id: TELEGRAF_ID, name: 'Telegraf', createdAt },
    ];
    prisma.links = [
      { projectId: TASKS_ID, technologyId: NESTJS_ID },
      { projectId: WEATHER_ID, technologyId: TELEGRAF_ID },
    ];

    // The search order: the weather bot is the closest one.
    const found: SearchResult[] = [
      {
        slug: 'bot-de-clima',
        title: 'Bot de Previsão do Tempo',
        distance: 0.3,
      },
      { slug: 'api-de-tarefas', title: 'API de Tarefas', distance: 0.6 },
    ];
    searched = [];
    model = new FakeModel([
      { toolCalls: [{ name: 'search-projects', input: { query: 'bot' } }] },
      'Sim: o Bot de Previsão do Tempo.',
    ]);

    const module = await Test.createTestingModule({
      imports: [AiModule.forRoot({ models: { default: model } })],
      providers: [
        PortfolioTools,
        { provide: PrismaService, useValue: prisma },
        // The AiAvailableGuard of search-projects reads it.
        {
          provide: ConfigService,
          useValue: new ConfigService({ AI_MODEL: 'fake' }),
        },
        {
          provide: SearchService,
          useValue: {
            search: async (text: string) => {
              searched.push(text);
              return found;
            },
          },
        },
      ],
    }).compile();
    await module.init();

    tools = module.get(PortfolioTools);
    ai = module.get(AiService);
  });

  it('search-projects returns the found projects, the closest first', async () => {
    const projects = await tools.search({ query: 'bot' });

    expect(projects).toEqual([
      {
        slug: 'bot-de-clima',
        title: 'Bot de Previsão do Tempo',
        summary: 'Bot de Telegram que responde a previsão do tempo.',
        technologies: ['Telegraf'],
      },
      {
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        summary: 'Uma API REST de lista de tarefas, com testes.',
        technologies: ['NestJS'],
      },
    ]);
  });

  it('get-project returns a published project, with its description', async () => {
    const project = await tools.get({ slug: 'api-de-tarefas' });

    expect(project).toEqual({
      slug: 'api-de-tarefas',
      title: 'API de Tarefas',
      summary: 'Uma API REST de lista de tarefas, com testes.',
      description: 'Cadastro, conclusão e filtros de tarefas.',
      technologies: ['NestJS'],
    });
  });

  it('get-project says there is no project for a draft or an unknown slug (RN01)', async () => {
    await expect(tools.get({ slug: 'rascunho-secreto' })).resolves.toEqual({
      error: 'No published project has the slug "rascunho-secreto".',
    });
    await expect(tools.get({ slug: 'nao-existe' })).resolves.toEqual({
      error: 'No published project has the slug "nao-existe".',
    });
  });

  it('the model calls search-projects, and reads what it returned', async () => {
    const result = await ai.generateText({
      prompt: 'Tem algum bot?',
      tools: [PortfolioTools],
    });

    expect(model.calls[0].tools).toEqual(['search-projects', 'get-project']);
    expect(searched).toEqual(['bot']);
    expect(model.calls[1].toolResults[0]).toMatchObject({
      toolName: 'search-projects',
      output: [
        expect.objectContaining({ slug: 'bot-de-clima' }),
        expect.objectContaining({ slug: 'api-de-tarefas' }),
      ],
    });
    expect(result.steps).toHaveLength(2);
    expect(result.text).toBe('Sim: o Bot de Previsão do Tempo.');
  });

  it('the model cannot send an input outside the schema', async () => {
    model = new FakeModel([
      { toolCalls: [{ name: 'search-projects', input: { query: 'x' } }] },
      'ok',
    ]);
    const result = await ai.generateText({
      model,
      prompt: 'x',
      tools: [PortfolioTools],
    });

    expect(searched).toEqual([]);
    // The model reads the validation error, and may try again.
    expect(result.steps[0].toolResults[0].error).toContain(
      'query: Too small: expected string to have >=2 characters',
    );
  });
});
