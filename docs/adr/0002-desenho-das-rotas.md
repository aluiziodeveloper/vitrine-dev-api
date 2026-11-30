# 0002. Desenho das rotas da API

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

A Vitrine ganhou as primeiras rotas, e cada rota nova vai repetir as mesmas escolhas: como chamar o recurso no endereço, como identificar um item, como representar uma ação que não é criar nem alterar, e qual status devolver. Se cada rota decidir do seu jeito, o site do portfólio e qualquer outro cliente da API precisam decorar exceções.

## Decisão

As rotas seguem quatro regras:

- **Recurso no plural, em inglês e minúsculo:** `/projects`. O código é em inglês, e o endereço segue o código.
- **Item pelo `id` no caminho:** `/projects/:id`. O `id` é um UUID, gerado pela API, nunca pelo cliente.
- **Filtros na _query string_:** `/projects?published=true`. O caminho identifica o recurso; a consulta muda como a lista aparece.
- **Ação que não é CRUD vira um `POST` num subcaminho com o nome da ação:** `POST /projects/:id/publish`.

E os status dizem o que aconteceu: 201 com o cabeçalho `Location` ao criar, 200 nas leituras, alterações e ações, e 204 ao remover.

## Consequências

- Quem usa a API adivinha o endereço de um recurso novo sem ler a documentação.
- A Vitrine fica com o desenho que o cliente HTTP espera, e o 201, o `Location` e o 204 precisam ser lembrados em cada rota nova.
- Mudar um endereço depois de publicado quebra quem já usa a API; por isso estas regras valem desde a primeira rota.
