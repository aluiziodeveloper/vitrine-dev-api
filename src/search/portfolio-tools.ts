import { AgentFunction } from '@nestjs/ai';
import { Public } from '@nestjs/authentication';
import { Injectable, UseGuards } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AiAvailableGuard } from '../ai/ai-available.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SearchService } from './search.service.js';

// What the model sends: the input schema of each tool. The descriptions go to the model too.
export const searchProjectsInput = z.object({
  query: z
    .string()
    .min(2)
    .max(200)
    .describe(
      'What to look for, in natural language: a skill, a technology or a kind of project',
    ),
});

export const getProjectInput = z.object({
  slug: z
    .string()
    .min(1)
    .max(100)
    .describe('The slug of a project, as search-projects returns it'),
});

// Each tool is declared twice, with the same name, description and schema:
// once for the app's own model calls, once for MCP clients outside the app.
const searchProjects = {
  name: 'search-projects',
  description:
    'Searches the published projects of the portfolio by meaning. Returns up to 3 projects, the closest first.',
  inputSchema: searchProjectsInput,
};

const getProject = {
  name: 'get-project',
  description:
    'Returns one published project of the portfolio by its slug, with its description.',
  inputSchema: getProjectInput,
};

// Tells MCP clients that a call changes nothing.
const readOnly = { annotations: { readOnlyHint: true } };

// How many projects one search gives the model.
export const TOOL_SEARCH_SIZE = 3;

export interface PortfolioProject {
  slug: string;
  title: string;
  summary: string | null;
  technologies: string[];
}

/**
 * The portfolio, as tools a model may call. Both only read published projects:
 * nothing a model asks for here changes data (RN15).
 */
// The authentication guard protects agent functions as it protects routes.
// These read only what the public routes already show.
@Public()
@Injectable()
export class PortfolioTools {
  constructor(
    private readonly prisma: PrismaService,
    private readonly searchService: SearchService,
  ) {}

  // The same rules as GET /portfolio/search: the AI has to be on (RN09), and
  // each search calls the model, so 10 per minute (RNF03).
  @AgentFunction(searchProjects)
  @Tool({ ...searchProjects, ...readOnly })
  @UseGuards(AiAvailableGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async search({
    query,
  }: z.infer<typeof searchProjectsInput>): Promise<PortfolioProject[]> {
    const found = await this.searchService.search(query, TOOL_SEARCH_SIZE);
    const slugs = found.map((result) => result.slug);
    const rows = await this.prisma.project.findMany({
      where: { published: true, slug: { in: slugs } },
      include: { technologies: true },
    });
    // The closest first, as the search found them.
    return slugs.flatMap((slug) =>
      rows
        .filter((project) => project.slug === slug)
        .map((project) => ({
          slug: project.slug,
          title: project.title,
          summary: project.summary,
          technologies: project.technologies.map((t) => t.name),
        })),
    );
  }

  @AgentFunction(getProject)
  @Tool({ ...getProject, ...readOnly })
  async get({ slug }: z.infer<typeof getProjectInput>) {
    const project = await this.prisma.project.findUnique({
      where: { slug },
      include: { technologies: true },
    });
    // RN01: a draft does not exist for the model. A message tells it so; null would say nothing.
    if (!project?.published) {
      return { error: `No published project has the slug "${slug}".` };
    }
    return {
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      description: project.description,
      technologies: project.technologies.map((t) => t.name),
    };
  }
}
