import { slugify, uniqueSlug } from './slug.js';

describe('slugify', () => {
  it('turns the title into lowercase words joined by hyphens', () => {
    expect(slugify('API de Tarefas')).toBe('api-de-tarefas');
  });

  it('removes accents', () => {
    expect(slugify('Gestão de Orçamento')).toBe('gestao-de-orcamento');
  });

  it('drops symbols and extra spaces', () => {
    expect(slugify('  NestJS + Prisma: a API!  ')).toBe('nestjs-prisma-a-api');
  });

  it('falls back to "projeto" when the title has no letter or number', () => {
    expect(slugify('!!!')).toBe('projeto');
  });
});

describe('uniqueSlug', () => {
  it('keeps the slug when it is free', () => {
    expect(uniqueSlug('blog-pessoal', ['api-de-tarefas'])).toBe('blog-pessoal');
  });

  it('adds -2 when the slug is taken', () => {
    expect(uniqueSlug('vitrine-dev', ['vitrine-dev'])).toBe('vitrine-dev-2');
  });

  it('counts up until it finds a free slug', () => {
    expect(uniqueSlug('vitrine-dev', ['vitrine-dev', 'vitrine-dev-2'])).toBe(
      'vitrine-dev-3',
    );
  });
});
