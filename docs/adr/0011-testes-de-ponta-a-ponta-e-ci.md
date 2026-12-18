# 0011. Testes de ponta a ponta e CI

- **Status:** aceita; a CI é atualizada pela [0015](0015-revisao-senior.md)
- **Data:** 2026-12-05

## Contexto

A Vitrine escreve os testes junto com cada funcionalidade: unitários com dublês, sem banco nem modelo, e de ponta a ponta no banco real. Três problemas sobravam. Os testes de ponta a ponta usavam o banco de desenvolvimento: apagavam as tabelas e trocavam o dono do seed por um usuário de teste, e o login do dono passava a dar 401. A CI não media cobertura, e a RNF05 pede uma meta. E sete dos nove arquivos de ponta a ponta montavam a aplicação sem o `setupApp`, sem helmet, CORS nem `/docs`: testavam uma aplicação diferente da que o `main.ts` sobe.

## Decisão

- **Um banco só para os testes:** a variável `TEST_DATABASE_URL` aponta para o banco `vitrine_test`, no mesmo PostgreSQL do compose. O `vitest.config.e2e.ts` troca o `DATABASE_URL` dos testes por ela, e se recusa a rodar se ela faltar ou for igual ao banco de desenvolvimento.
- **As migrations antes dos testes:** o `globalSetup` do Vitest (`test/global-setup.ts`) roda `prisma migrate deploy` no banco dos testes uma vez, antes do primeiro arquivo. Na primeira vez, o Prisma cria o banco. A CI usa o mesmo caminho, sem passo próprio de migration.
- **Cobertura com meta nos services (D11):** o `vitest.config.ts` mede todos os arquivos de `src`, menos o código gerado e os dublês, e exige 80% de linhas, comandos, funções e ramos nos arquivos `*.service.ts`. A CI roda `npm run test:cov`: abaixo da meta, ela fica vermelha.
- **A aplicação de teste igual à de produção:** a função `createE2eApp` (`test/e2e-app.ts`) monta a aplicação dos testes de ponta a ponta com o `AppModule` e o `setupApp`, como o `main.ts`. Todos os arquivos usam essa função.

## Consequências

- Rodar os testes de ponta a ponta não mexe mais no banco de desenvolvimento: não é preciso rodar o seed depois.
- Quem clona o projeto precisa da `TEST_DATABASE_URL` no `.env` (está no `.env.example`); sem ela, os testes param com uma mensagem que diz o que fazer.
- A meta vale para os services, onde moram as regras de negócio. Controllers, módulos e configuração ficam de fora da meta: quem testa esses arquivos são os testes de ponta a ponta, que não entram na conta da cobertura.
- Cobertura alta mostra que o código rodou num teste, não que o teste confere o resultado certo.
- Uma mudança no `setupApp` vale para a API e para todos os testes de ponta a ponta de uma vez.
