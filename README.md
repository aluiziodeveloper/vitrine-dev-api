# Vitrine Dev

A API do meu portfólio: os meus projetos, um formulário de contato e um assistente que responde a recrutadores com base no que eu construí. NestJS, Prisma, PostgreSQL com pgvector e IA local com o Ollama, tudo em contêineres.

[![CI](https://github.com/aluiziodeveloper/vitrine-dev-api/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/aluiziodeveloper/vitrine-dev-api/actions/workflows/ci.yml)
[![Cobertura dos services: mínimo de 80%, cobrado pela CI](https://img.shields.io/badge/cobertura_dos_services-m%C3%ADnimo_80%25-brightgreen)](vitest.config.ts)
[![Imagem no GitHub Container Registry](https://img.shields.io/badge/imagem-ghcr.io-blue)](https://github.com/aluiziodeveloper/vitrine-dev-api/pkgs/container/vitrine-dev-api)

![O site do portfólio listando os projetos, o filtro por tecnologia, o envio do contato e a documentação da API no Swagger](docs/demo.gif)

## O que ela faz

**Para quem visita o portfólio** (rotas públicas):

- Lista os projetos publicados, com filtro por tecnologia (`GET /portfolio/projects`).
- Busca os projetos pelo sentido da frase, não só pelas palavras (`GET /portfolio/search`).
- Responde perguntas sobre o meu trabalho, citando os projetos que usou (`POST /portfolio/questions`).
- Compara uma vaga com os meus projetos: o que eles provam e o que falta (`POST /portfolio/job-match`).
- Recebe mensagens de contato, que a IA classifica e resume (`POST /contact-messages`).

**Para mim, o dono** (com login):

- Cadastro de projetos e tecnologias, com rascunho da descrição feito pela IA a partir das minhas anotações.
- Publicar, destacar e tirar do ar; ler e arquivar as mensagens.

**Para outros programas:** a busca e a leitura dos projetos como ferramentas de MCP (`search-projects` e `get-project`), em `POST /mcp`.

A documentação de todas as rotas fica em `/docs` (Swagger). A saúde, em `/health` e `/health/ready`.

## Como subir

### Produção na sua máquina, com um comando

Precisa só do Docker. O Caddy serve o site e a API em `https://localhost:8443`, com HTTPS; a API vem da imagem que a CI publica.

```bash
git clone https://github.com/aluiziodeveloper/vitrine-dev-api.git
git clone https://github.com/aluiziodeveloper/vitrine-dev-site.git
cd vitrine-dev-api
cp .env.production.example .env.production   # preencha os segredos (openssl rand -hex 32)
docker compose -f compose.prod.yaml --env-file .env.production up -d --wait
docker compose -f compose.prod.yaml --env-file .env.production run --rm api node dist/scripts/create-owner.js
```

Na primeira subida, o serviço `models` baixa os modelos do Ollama, alguns gigabytes. O navegador só confia no endereço depois que você instala a autoridade local do Caddy:

```bash
docker compose -f compose.prod.yaml --env-file .env.production cp proxy:/data/caddy/pki/authorities/local/root.crt caddy-root.crt
```

Backup e restauração do banco: `sh scripts/backup.sh` e `sh scripts/restore.sh backups/<arquivo>.dump`.

### Desenvolvimento

Precisa do Node.js da versão do `.nvmrc` e do Docker.

```bash
docker compose up -d          # PostgreSQL e Ollama
cp .env.example .env
npm ci
npx prisma migrate deploy
npx prisma db seed            # o dono e projetos de exemplo
npm run start:dev             # http://localhost:3000
```

Com `AI_MODEL=fake`, o padrão do `.env.example`, a API roda sem nenhum modelo baixado.

## Testes

```bash
npm test             # unitários
npm run test:cov     # unitários, com a meta de cobertura dos services
npm run test:e2e     # de ponta a ponta, num banco próprio
npm run test:eval    # o assistente com o modelo de verdade, fora da CI
```

A CI roda formatação, lint, tipos, os testes, o build e a imagem Docker em todo PR. No merge, ela publica a imagem que passou em tudo.

## Decisões

Cada decisão importante tem um registro em [`docs/adr`](docs/adr), com o contexto, o que foi escolhido e o custo. Os termos do projeto estão no [glossário](docs/glossario.md).

| ADR | Decisão |
| --- | --- |
| [0001](docs/adr/0001-registrar-decisoes.md) | Registrar as decisões do projeto |
| [0002](docs/adr/0002-desenho-das-rotas.md) | Desenho das rotas da API |
| [0003](docs/adr/0003-modulos-controllers-e-services.md) | Módulos, controllers e services |
| [0004](docs/adr/0004-validacao-com-zod.md) | Validação na entrada com Zod |
| [0005](docs/adr/0005-banco-de-dados-com-prisma-e-postgresql.md) | Banco de dados com Prisma e PostgreSQL |
| [0006](docs/adr/0006-relacionamentos-e-consultas.md) | Relacionamentos e consultas |
| [0007](docs/adr/0007-erros-interceptors-e-middleware.md) | Erros, interceptors e middleware |
| [0008](docs/adr/0008-autenticacao-e-seguranca.md) | Autenticação e segurança |
| [0009](docs/adr/0009-ia-local-com-ollama.md) | IA local com Ollama |
| [0010](docs/adr/0010-documentacao-com-openapi.md) | Documentação com OpenAPI |
| [0011](docs/adr/0011-testes-de-ponta-a-ponta-e-ci.md) | Testes de ponta a ponta e CI |
| [0012](docs/adr/0012-busca-semantica-e-rag.md) | Busca semântica e RAG |
| [0013](docs/adr/0013-agentes-ferramentas-e-mcp.md) | Agentes, ferramentas e MCP |

## O que eu aprendi

O que mais me ensinou neste projeto foi desconfiar do que parece funcionar. Escrever o teste antes e vê-lo falhar me mostrou, mais de uma vez, que eu estava testando a coisa errada.

A parte mais difícil foi a IA local. O modelo erra, demora e às vezes nem está no ar, e a API precisava continuar útil assim: com prazo, com plano B, com o código decidindo o que o modelo não deve decidir, e com uma avaliação que roda o modelo de verdade em vez de confiar na impressão de uma conversa.

Na produção, aprendi que um backup só vale depois de restaurado. Apaguei o banco de propósito, trouxe os dados de volta e, no caminho, descobri que uma restauração que falhava deixava o site fora do ar.

Se começasse de novo, pensaria no proxy e no HTTPS desde o primeiro dia, e não só no fim. Do que mais me orgulho: qualquer pessoa clona este repositório e, com poucos comandos, sobe a Vitrine inteira, com o site, a API, o banco, a IA e o HTTPS, a partir de uma imagem que só existe porque passou por todos os testes.
