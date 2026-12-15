import { randomUUID } from 'node:crypto';
import type {
  ContactMessage,
  Project,
  Technology,
  User,
} from '../generated/prisma/client.js';

interface ProjectWhere {
  published?: boolean;
  slug?: { startsWith: string } | { in: string[] };
  technologies?: { some: { name: string } };
  featuredAt?: { not: null };
}

interface ProjectData {
  slug?: string;
  title?: string;
  summary?: string | null;
  description?: string | null;
  published?: boolean;
  featuredAt?: Date | null;
  technologies?: { set: { id: string }[] };
}

interface MessageWhere {
  archivedAt: null | { not: null };
  category?: ContactMessage['category'];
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
    const { published, slug, technologies, featuredAt } = where;
    return this.projects.filter(
      (project) =>
        (published === undefined || project.published === published) &&
        (slug === undefined ||
          ('in' in slug
            ? slug.in.includes(project.slug)
            : project.slug.startsWith(slug.startsWith))) &&
        (featuredAt === undefined || project.featuredAt !== null) &&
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

  // The SQL the code ran by hand (pgvector), with its values, for the tests to read.
  rawQueries: { sql: string; values: unknown[] }[] = [];

  $executeRaw = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<number> => {
    this.rawQueries.push({ sql: strings.join('?'), values });
    return 1;
  };

  // What a SELECT written by hand answers: the test sets the rows.
  rawRows: unknown[] = [];

  $queryRaw = async <T>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T> => {
    this.rawQueries.push({ sql: strings.join('?'), values });
    return this.rawRows as T;
  };

  $transaction = async <T>(fn: (tx: this) => Promise<T>): Promise<T> =>
    fn(this);

  project = {
    findMany: async (
      args: {
        where?: ProjectWhere;
        include?: Include;
        orderBy?: { featuredAt?: 'asc' };
        skip?: number;
        take?: number;
      } = {},
    ) => {
      const { skip = 0, take } = args;
      const projects = this.filterProjects(args.where);
      if (!Array.isArray(args.orderBy) && args.orderBy?.featuredAt) {
        projects.sort(
          (a, b) =>
            (a.featuredAt?.getTime() ?? 0) - (b.featuredAt?.getTime() ?? 0),
        );
      }
      return projects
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
        description: args.data.description ?? null,
        published: args.data.published ?? false,
        featuredAt: args.data.featuredAt ?? null,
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

  contactMessages: ContactMessage[] = [];

  private filterMessages(where: MessageWhere) {
    return this.contactMessages.filter(
      (message) =>
        (where.archivedAt === null
          ? message.archivedAt === null
          : message.archivedAt !== null) &&
        (where.category === undefined || message.category === where.category),
    );
  }

  contactMessage = {
    create: async (args: {
      data: { name: string; email: string; message: string };
    }) => {
      const message: ContactMessage = {
        id: randomUUID(),
        ...args.data,
        category: null,
        aiSummary: null,
        archivedAt: null,
        createdAt: new Date(),
      };
      this.contactMessages.push(message);
      return message;
    },

    findMany: async (args: {
      where: MessageWhere;
      skip: number;
      take: number;
    }) =>
      this.filterMessages(args.where).slice(args.skip, args.skip + args.take),

    count: async (args: { where: MessageWhere }) =>
      this.filterMessages(args.where).length,

    findUnique: async (args: { where: { id: string } }) =>
      this.contactMessages.find((message) => message.id === args.where.id) ??
      null,

    update: async (args: {
      where: { id: string };
      data: Partial<ContactMessage>;
    }) => {
      const message = this.contactMessages.find(
        (item) => item.id === args.where.id,
      );
      if (!message) {
        throw new Error(
          `FakePrismaService: no contact message ${args.where.id}`,
        );
      }
      Object.assign(message, args.data);
      return message;
    },
  };

  users: User[] = [];

  private withoutHash(user: User | undefined, omit?: { passwordHash: true }) {
    if (!user) {
      return null;
    }
    if (!omit?.passwordHash) {
      return user;
    }
    const { passwordHash: _, ...rest } = user;
    return rest;
  }

  user = {
    create: async (args: {
      data: { email: string; passwordHash: string };
      omit?: { passwordHash: true };
    }) => {
      const user: User = {
        id: randomUUID(),
        ...args.data,
        createdAt: new Date(),
      };
      this.users.push(user);
      return this.withoutHash(user, args.omit);
    },

    findUnique: async (args: {
      where: { id: string } | { email: string };
      omit?: { passwordHash: true };
    }) => {
      const where = args.where;
      const user = this.users.find((item) =>
        'id' in where
          ? item.id === where.id
          : item.email.toLowerCase() === where.email.toLowerCase(),
      );
      return this.withoutHash(user, args.omit);
    },

    upsert: async (args: {
      where: { email: string };
      update: { passwordHash: string };
      create: { email: string; passwordHash: string };
      omit?: { passwordHash: true };
    }) => {
      const found = this.users.find(
        (item) => item.email.toLowerCase() === args.where.email.toLowerCase(),
      );
      if (!found) {
        return this.user.create({ data: args.create, omit: args.omit });
      }
      Object.assign(found, args.update);
      return this.withoutHash(found, args.omit);
    },
  };
}
