import { randomUUID } from 'node:crypto';
import type { Project, Technology } from '../generated/prisma/client.js';

interface ProjectWhere {
  published?: boolean;
  slug?: { startsWith: string };
  technologies?: { some: { name: string } };
}

interface ProjectData {
  slug?: string;
  title?: string;
  summary?: string | null;
  published?: boolean;
  technologies?: { set: { id: string }[] };
}

interface Include {
  technologies?: unknown;
}

export class FakePrismaService {
  projects: Project[] = [];
  technologies: Technology[] = [];
  links: { projectId: string; technologyId: string }[] = [];

  private include(project: Project, include?: Include) {
    if (!include?.technologies) {
      return project;
    }
    const technologies = this.technologies
      .filter((technology) =>
        this.links.some(
          (link) =>
            link.projectId === project.id &&
            link.technologyId === technology.id,
        ),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    return { ...project, technologies };
  }

  private filterProjects(where: ProjectWhere = {}) {
    const { published, slug, technologies } = where;
    return this.projects.filter(
      (project) =>
        (published === undefined || project.published === published) &&
        (slug === undefined || project.slug.startsWith(slug.startsWith)) &&
        (technologies === undefined ||
          this.technologies.some(
            (technology) =>
              technology.name.toLowerCase() ===
                technologies.some.name.toLowerCase() &&
              this.links.some(
                (link) =>
                  link.projectId === project.id &&
                  link.technologyId === technology.id,
              ),
          )),
    );
  }

  project = {
    findMany: async (
      args: {
        where?: ProjectWhere;
        include?: Include;
        skip?: number;
        take?: number;
      } = {},
    ) => {
      const { skip = 0, take } = args;
      return this.filterProjects(args.where)
        .slice(skip, take === undefined ? undefined : skip + take)
        .map((project) => this.include(project, args.include));
    },

    count: async (args: { where?: ProjectWhere } = {}) =>
      this.filterProjects(args.where).length,

    findUnique: async (args: {
      where: { id?: string; slug?: string };
      include?: Include;
    }) => {
      const { id, slug } = args.where;
      const project = this.projects.find(
        (item) =>
          (id === undefined || item.id === id) &&
          (slug === undefined || item.slug === slug),
      );
      return project ? this.include(project, args.include) : null;
    },

    create: async (args: { data: ProjectData; include?: Include }) => {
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
      return this.include(project, args.include);
    },

    update: async (args: {
      where: { id: string };
      data: ProjectData;
      include?: Include;
    }) => {
      const project = this.projects.find((item) => item.id === args.where.id);
      if (!project) {
        throw new Error(`FakePrismaService: no project ${args.where.id}`);
      }
      const { technologies, ...data } = args.data;
      if (technologies) {
        for (const { id } of technologies.set) {
          if (!this.technologies.some((technology) => technology.id === id)) {
            throw new Error(`FakePrismaService: no technology ${id}`);
          }
        }
        this.links = this.links
          .filter((link) => link.projectId !== project.id)
          .concat(
            technologies.set.map(({ id }) => ({
              projectId: project.id,
              technologyId: id,
            })),
          );
      }
      Object.assign(project, data, { updatedAt: new Date() });
      return this.include(project, args.include);
    },

    delete: async (args: { where: { id: string } }) => {
      const index = this.projects.findIndex(
        (project) => project.id === args.where.id,
      );
      if (index === -1) {
        throw new Error(`FakePrismaService: no project ${args.where.id}`);
      }
      this.links = this.links.filter(
        (link) => link.projectId !== args.where.id,
      );
      return this.projects.splice(index, 1)[0];
    },
  };

  technology = {
    findMany: async (args: { where?: { id?: { in: string[] } } } = {}) => {
      const ids = args.where?.id?.in;
      return this.technologies.filter(
        (technology) => ids === undefined || ids.includes(technology.id),
      );
    },

    // The name column is citext in the database: the comparison ignores case.
    findUnique: async (args: { where: { id?: string; name?: string } }) => {
      const { id, name } = args.where;
      return (
        this.technologies.find(
          (technology) =>
            (id === undefined || technology.id === id) &&
            (name === undefined ||
              technology.name.toLowerCase() === name.toLowerCase()),
        ) ?? null
      );
    },

    create: async (args: { data: { name: string } }) => {
      const technology: Technology = {
        id: randomUUID(),
        name: args.data.name,
        createdAt: new Date(),
      };
      this.technologies.push(technology);
      return technology;
    },

    delete: async (args: { where: { id: string } }) => {
      const index = this.technologies.findIndex(
        (technology) => technology.id === args.where.id,
      );
      if (index === -1) {
        throw new Error(`FakePrismaService: no technology ${args.where.id}`);
      }
      this.links = this.links.filter(
        (link) => link.technologyId !== args.where.id,
      );
      return this.technologies.splice(index, 1)[0];
    },
  };
}
