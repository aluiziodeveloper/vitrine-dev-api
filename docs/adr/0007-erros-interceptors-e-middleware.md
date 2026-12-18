# 0007. Erros, interceptors e middleware

- **Status:** aceita; o log de acesso é atualizado pela [0015](0015-revisao-senior.md)
- **Data:** 2026-12-02

## Contexto

Até o módulo 06, cada erro saía num formato: o Zod devolvia uma lista de mensagens, as exceptions dos services e o `ParseUUIDPipe` devolviam um texto, e o 500 não tinha nem o campo `error`. Os pedidos que perdiam uma corrida no banco (o slug e o nome de tecnologia repetidos, o `DELETE` repetido, a transação serializável dos destaques) recebiam 500, como se o servidor tivesse quebrado. E nada registrava o que a API respondeu, nem ligava uma resposta de erro ao log.

## Decisão

- **Os erros do Prisma traduzidos num lugar só:** a função `toHttpException` (`src/prisma/prisma-errors.ts`) troca o P2002 (valor único repetido) por 409, o P2025 (registro que não existe mais) por 404 e o P2034 (conflito de transação) por 409, com a dica de tentar de novo. Os outros erros do Prisma continuam 500. As conferências dos services ficam, porque dão a mensagem específica; a tradução cobre o pedido que passou por elas e perdeu a corrida.
- **Um formato único de erro:** o `ErrorResponseFilter` (`src/common/error-response.filter.ts`) pega toda exceção e responde `{ statusCode, error, message, details?, path, requestId? }`. Uma lista de mensagens, como a do Zod, vai para `details`, com a `message` `Validation failed`. Um erro inesperado vira 500 com a mensagem genérica, e o detalhe vai só para o log.
- **As mensagens ficam em inglês:** as do Zod e as dos services, como o código. Quem mostra o erro ao visitante, como o site do portfólio, decide o texto a partir do `statusCode` e do `details`.
- **Um log por resposta, no interceptor:** o `ResponseTimeInterceptor` registra o método, o endereço, o status, o tempo, o controller e o método que atendeu, e o id da requisição. Ele escreve quando a resposta sai (o evento `finish`), porque o status de um erro só existe depois do filtro.
- **Um id por requisição, no middleware:** o `RequestIdMiddleware` aceita o `X-Request-Id` do cliente, se tiver de 1 a 64 letras, números, `_` ou `-`, e cria um UUID nos outros casos. O id volta no cabeçalho `X-Request-Id`, no corpo de erro e nas linhas do log.
- **As peças globais registradas no `AppModule`:** o filtro com `APP_FILTER`, o interceptor com `APP_INTERCEPTOR` e o middleware no `configure`, para os testes de ponta a ponta montarem a API igual à que roda.

## Consequências

- Quem consome a API trata um formato só de erro, e o 409 de uma corrida diz que tentar de novo pode dar certo.
- Com o id da resposta, o dono acha no log o erro que um visitante relatou, sem expor a pilha do erro na resposta.
- O formato de erro é um contrato: o teste de ponta a ponta que confere o corpo inteiro falha quando um campo muda, como aconteceu com o `requestId`.
- Uma rota que não existe não passa pelo interceptor, e não aparece no log. Ela recebe o id do middleware e o formato do filtro.
- O log é texto no terminal, sem um formato para ferramentas de busca de logs.
