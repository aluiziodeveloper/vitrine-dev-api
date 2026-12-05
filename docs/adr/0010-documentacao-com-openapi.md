# 0010. Documentação com OpenAPI

- **Status:** aceita
- **Data:** 2026-12-05

## Contexto

Quem usa a Vitrine, seja o site do portfólio ou outra pessoa desenvolvedora, precisava descobrir as rotas, os corpos e as respostas lendo o código ou a coleção de requisições. A RNF02 pede a documentação em `/docs`. Uma documentação escrita à mão envelhece a cada mudança de rota; a Vitrine já tem os schemas Zod de cada corpo e cada consulta, e queria que eles fossem a fonte da documentação também.

## Decisão

- **O documento sai do código:** o `@nestjs/swagger` 12 monta o documento OpenAPI 3.0 na subida da API (`src/openapi.ts`), a partir dos controllers. A página fica em `/docs`, e o documento em JSON, em `/docs-json`. O `setupApp` registra os dois, e os testes de ponta a ponta usam o mesmo caminho.
- **O Zod descreve os corpos:** o Swagger 12 lê o `schema` do `@Body` e do `@Query` pelo Standard Schema e converte com o JSON Schema do Zod 4. O `.meta()` acrescenta descrição e exemplo a um campo.
- **O plugin da CLI ficou de fora:** ele lê classes e comentários. Os DTOs da Vitrine são schemas Zod, e as respostas são tipos do Prisma: com o plugin, as respostas viravam `type: Object`.
- **Cada resposta tem um schema Zod:** `projectSchema`, `technologySchema`, `contactMessageSchema`, `accessTokenSchema`, `userSchema` e `aiStatusSchema`, ligados às rotas pelo `standardSchema` do `@ApiOkResponse` e do `@ApiCreatedResponse`. O `.meta({ id })` dá nome ao schema, e ele aparece uma vez em `components.schemas`. O `pageSchema(item)` descreve uma página.
- **Datas são texto:** a resposta JSON leva a data como texto ISO, e o schema usa `z.iso.datetime()`. O `z.date()` não tem JSON Schema e derruba a montagem do documento.
- **Os schemas de resposta são estritos:** com `z.strictObject`, um campo que a API devolve e o documento não conhece faz o teste falhar.
- **O token e os erros no documento:** o `addBearerAuth()` cria o esquema `bearer`. O decorator `ApiOwner()` (`src/common/api-docs.ts`) marca a rota do dono com o cadeado e a resposta 401; o `ApiError(status, descrição)` documenta um erro com o corpo do `ErrorResponseFilter` (`errorResponseSchema`). As rotas de IA documentam o 502 (RN10) e o 503 (RN09).
- **Testes conferem o documento:** os de ponta a ponta conferem a página, o corpo lido do Zod, o schema nomeado, que só as rotas públicas ficam sem cadeado, e que a resposta real passa no schema documentado.

## Consequências

- Mudou a rota, mudou o documento, sem passo manual. Uma resposta nova sem decorator aparece no documento sem corpo descrito.
- O schema de resposta repete os campos do model do Prisma. Um campo novo no banco quebra o teste de ponta a ponta até entrar no schema: é o aviso de que o documento precisa mudar.
- O documento é público: qualquer pessoa vê as rotas do dono. O que protege as rotas continua sendo o guard, e o documento não mostra segredo nenhum.
- O Swagger UI guarda o token no navegador (`persistAuthorization`), para sobreviver a um recarregamento da página.
- O exemplo de cada resposta é gerado do schema: o `statusCode` do erro aparece como 599, o maior valor permitido.
