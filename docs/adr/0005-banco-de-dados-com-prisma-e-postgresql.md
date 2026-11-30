# 0005. Banco de dados com Prisma e PostgreSQL

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

Até o módulo 04, os projetos moravam numa lista na memória do service, e sumiam a cada reinício da API. A Vitrine precisa guardar os dados fora do processo, num banco que rode igual na máquina de quem desenvolve, na CI e em produção.

## Decisão

- **PostgreSQL 18 pelo Docker Compose:** a versão vai fixa no `compose.yaml` e no serviço da CI, e os dados ficam num volume.
- **Prisma 7 como ORM:** o `schema.prisma` descreve as tabelas, as migrations ficam versionadas em `prisma/migrations`, e o client é gerado em `src/generated/prisma`, fora do Git, pelo `postinstall`. As versões do Prisma vão fixas na instalação.
- **O endereço do banco numa variável validada:** o `DATABASE_URL` passa pelo schema do Zod no `ConfigModule`, e a API não sobe sem ele.
- **O banco como provider:** o `PrismaService` estende o `PrismaClient`, consulta o banco ao subir, e é exportado pelo `PrismaModule`, que cada módulo importa.
- **Regras também no banco:** o slug tem um índice único. O service calcula o slug livre, e o índice segura dois pedidos ao mesmo tempo.
- **Testes:** os unitários do service usam um dublê, o `FakePrismaService`; os de ponta a ponta usam o banco de verdade, limpo antes de cada teste.

## Consequências

- Os dados sobrevivem aos reinícios, e qualquer pessoa reconstrói o banco do zero com as migrations e o seed.
- Os testes de ponta a ponta precisam do banco no ar, e apagam os projetos do banco em que rodam. Um banco só para os testes fica para o módulo 11.
- Dois pedidos simultâneos com o mesmo título podem receber um 500 do índice único. A resposta certa, 409, vem com o tratamento de erros do módulo 07.
- O dublê precisa acompanhar as consultas que o service faz, e não confere o que só o banco confere, como o índice único.
