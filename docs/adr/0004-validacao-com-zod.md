# 0004. Validação na entrada com Zod

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

Até o módulo 03, a Vitrine aceitava qualquer corpo e qualquer consulta. Um pedido sem título derrubava a criação com 500, `?published=sim` virava `false` sem aviso, e um `PATCH` conseguia trocar o `id` e publicar o projeto sem passar pela rota de publicação. O tipo do TypeScript não ajuda aqui: ele some quando o código roda, e o corpo chega como o cliente mandou.

## Decisão

Tudo o que entra pela API é conferido antes de chegar ao controller:

- **Corpo e consulta por schemas do Zod:** cada rota declara o seu schema no decorator, como `@Body({ schema: createProjectSchema })`, e o tipo do parâmetro sai do schema, com o `z.infer`. Uma regra, um lugar.
- **Um pipe global:** o `StandardSchemaValidationPipe`, registrado no `AppModule` com o `APP_PIPE`, confere todo parâmetro que tem schema. Registrado no módulo, e não no `main.ts`, ele vale também nos testes de ponta a ponta.
- **Corpo estrito:** os schemas do corpo usam `z.strictObject`, e um campo desconhecido responde 400. A consulta usa `z.object`, que ignora parâmetros que a rota não conhece.
- **Schemas derivados:** a alteração deriva da criação, com `.extend()` e `.partial()`, para a regra de um campo não ser escrita duas vezes.
- **O `id` da rota pelo `ParseUUIDPipe`:** um `id` que não é UUID responde 400; um UUID que não existe responde 404.

## Consequências

- Um pedido malformado responde 400 com uma mensagem por campo, e o service só recebe dados no formato certo.
- O formato dos erros ainda varia: o pipe do Zod devolve uma lista de mensagens, e o `ParseUUIDPipe`, uma mensagem só. O formato único de erro fica para o módulo 07.
- As mensagens do Zod saem em inglês.
- A Vitrine depende do Zod, a mesma biblioteca que valida as variáveis de ambiente e a resposta da IA, mais adiante.
