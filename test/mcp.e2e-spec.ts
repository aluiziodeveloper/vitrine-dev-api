import type { Client } from '@modelcontextprotocol/client';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connectMcpClient } from '@nestjs/mcp/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AiAvailableGuard } from './../src/ai/ai-available.guard.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { signInAsOwner } from './owner.js';
import type { Env } from './../src/config/env.js';
import { createE2eApp } from './e2e-app.js';

// An MCP client connected to the whole application in memory: the global guards,
// pipe and filter run around each tool call, as they do over HTTP.
describe('MCP server (e2e)', () => {
  let app: INestApplication<App>;
  let client: Client;

  // A tool answers with one text block: the JSON of what the method returned.
  async function call(name: string, args: Record<string, unknown>) {
    const result = await client.callTool({ name, arguments: args });
    const [block] = result.content as { type: string; text: string }[];
    return { isError: result.isError, text: block.text };
  }

  beforeEach(async () => {
    app = await createE2eApp();
    const prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.project.createMany({
      data: [
        {
          slug: 'bot-de-clima',
          title: 'Bot de Previsão do Tempo',
          summary: 'Bot de Telegram que responde a previsão do tempo.',
          published: true,
        },
        {
          slug: 'vitrine-dev',
          title: 'Vitrine Dev',
          summary: 'Um rascunho sobre a previsão do tempo.',
        },
      ],
    });
    const owner = await signInAsOwner(app);
    await owner.post('/projects/reindex').expect(200, { indexed: 1 });
    client = await connectMcpClient(app);
  });

  afterEach(async () => {
    await client.close();
    await app.close();
  });

  it('lists the two portfolio tools, both read-only', async () => {
    const { tools } = await client.listTools();

    expect(
      tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint]),
    ).toEqual([
      ['search-projects', true],
      ['get-project', true],
    ]);
  });

  it('search-projects answers without a signed-in user, and only published projects', async () => {
    const result = await call('search-projects', {
      query: 'previsão do tempo',
    });

    expect(result.isError).toBeFalsy();
    expect(JSON.parse(result.text)).toEqual([
      {
        slug: 'bot-de-clima',
        title: 'Bot de Previsão do Tempo',
        summary: 'Bot de Telegram que responde a previsão do tempo.',
        technologies: [],
      },
    ]);
  });

  it('get-project says there is no draft (RN01)', async () => {
    const result = await call('get-project', { slug: 'vitrine-dev' });

    expect(JSON.parse(result.text)).toEqual({
      error: 'No published project has the slug "vitrine-dev".',
    });
  });

  it('refuses an invalid input before the method runs', async () => {
    const result = await call('search-projects', { query: 'x' });

    expect(result.isError).toBe(true);
    expect(result.text).toContain(
      'query: Too small: expected string to have >=2 characters',
    );
  });

  it('limits search-projects to 10 calls a minute, as GET /portfolio/search', async () => {
    for (let i = 0; i < 10; i++) {
      const result = await call('search-projects', { query: 'clima' });
      expect(result.isError).toBeFalsy();
    }

    const result = await call('search-projects', { query: 'clima' });

    expect(result.isError).toBe(true);
    expect(result.text).toContain('Too many requests');
  });

  it('answers that the AI is off, as the HTTP routes do (RN09)', async () => {
    await client.close();
    await app.close();
    // The real guard, reading AI_MODEL=off: the env is read once, at startup.
    app = await createE2eApp((builder) =>
      builder
        .overrideGuard(AiAvailableGuard)
        .useValue(
          new AiAvailableGuard(
            new ConfigService<Env, true>({ AI_MODEL: 'off' }),
          ),
        ),
    );
    client = await connectMcpClient(app);

    const result = await call('search-projects', { query: 'clima' });

    expect(result.isError).toBe(true);
    expect(result.text).toContain('AI is turned off on this server');
  });

  it('serves the endpoint without a token', async () => {
    // 405, not 401: the route is public, and it keeps no stream to open with GET.
    await request(app.getHttpServer()).get('/mcp').expect(405);
  });
});
