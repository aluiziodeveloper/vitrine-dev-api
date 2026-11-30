import { randomUUID } from 'node:crypto';
import type { Project } from '../generated/prisma/client.js';

interface ProjectWhere {
  published?: boolean;
  slug?: { startsWith: string };
}

interface ProjectData {
  slug?: string;
  title?: string;
  summary?: string | null;
  published?: boolean;
}

export class FakePrismaService {
  projects: Project[] = [];

  project = {
    findMany: async (args: { where?: ProjectWhere } = {}) => {
      const { published, slug } = args.where ?? {};
      return this.projects.filter(
        (project) =>
          (published === undefined || project.published === published) &&
          (slug === undefined || project.slug.startsWith(slug.startsWith)),
      );
    },

    findUnique: async (args: { where: { id: string } }) =>
      this.projects.find((project) => project.id === args.where.id) ?? null,

    create: async (args: { data: ProjectData }) => {
      const now = new Date();
      const project: Project = {
        id: randomUUID(),
        slug: args.data.slug ?? '',
        title: args.data.title ?? '',
        summary: args.data.summary ?? null,
        published: args.data.published ?? false,
        createdAt: now,
        updatedAt: now,
      };
      this.projects.push(project);
      return project;
    },

    update: async (args: { where: { id: string }; data: ProjectData }) => {
      const project = this.projects.find((item) => item.id === args.where.id);
      if (!project) {
        throw new Error(`FakePrismaService: no project ${args.where.id}`);
      }
      Object.assign(project, args.data, { updatedAt: new Date() });
      return project;
    },

    delete: async (args: { where: { id: string } }) => {
      const index = this.projects.findIndex(
        (project) => project.id === args.where.id,
      );
      if (index === -1) {
        throw new Error(`FakePrismaService: no project ${args.where.id}`);
      }
      return this.projects.splice(index, 1)[0];
    },
  };
}
