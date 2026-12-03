# 0006. Relacionamentos e consultas

- **Status:** aceita
- **Data:** 2026-12-02

## Contexto

Até o módulo 05, a Vitrine tinha uma tabela só. O portfólio precisa de tecnologias ligadas aos projetos, de regras para publicar e destacar, de rotas para o visitante, de listas que crescem e das mensagens de contato. Cada uma dessas peças repete escolhas: onde a regra mora, como a lista é paginada, o que o visitante pode ver.

## Decisão

- **Tecnologias numa tabela própria:** o nome é único sem diferenciar maiúsculas, pelo tipo `citext` do PostgreSQL. A extensão é criada na própria migration, com `CREATE EXTENSION IF NOT EXISTS citext`. O service responde 409 para o nome repetido (RN04).
- **Projetos e tecnologias, muitos para muitos:** a relação implícita do Prisma, com a tabela de ligação `_ProjectToTechnology`. O `PUT /projects/:id/technologies` troca a lista inteira, e um id desconhecido responde 400. Toda resposta de projeto traz as tecnologias, em ordem alfabética.
- **Regras de estado no service:** publicar exige resumo e pelo menos uma tecnologia (RN03); só um projeto publicado é destacado; despublicar tira o destaque. A regra quebrada responde 422.
- **Destaques numa transação serializável:** no máximo três (RN11). Tirar o destaque mais antigo e dar ao novo acontecem juntos, ou não acontecem, e o nível `Serializable` impede que dois pedidos simultâneos passem do limite.
- **Rotas do visitante em `/portfolio`:** mostram só projetos publicados (RN01), e o projeto é achado pelo slug. Um rascunho responde 404, como se não existisse.
- **Listas paginadas com um schema comum:** o `paginationQuerySchema` (`src/common/pagination.ts`) dá 10 itens por página, no máximo 50 (RN12). A resposta é `{ items, page, pageSize, total }`, numa ordem estável, com o `id` como desempate.
- **Mensagens de contato:** o schema do Zod confere nome, e-mail e texto de 10 a 2.000 caracteres (RN05). Arquivar tira a mensagem da caixa de entrada sem apagar.
- **Testes de ponta a ponta, um arquivo de cada vez:** os arquivos dividem o mesmo banco, e o `fileParallelism: false` evita que um apague os dados do outro.

## Consequências

- O visitante tem rotas próprias, e o site do portfólio não precisa saber o que é rascunho.
- Dois pedidos simultâneos podem receber 500: o índice único do nome da tecnologia e a transação serializável recusam o que passaria da regra. A resposta certa, 409, vem com o tratamento de erros do módulo 07.
- A RN03 é conferida no momento de publicar. Depois disso, tirar o resumo ou as tecnologias de um projeto publicado ainda é permitido, e ele continua no portfólio.
- A lista do dono, `GET /projects`, não é paginada: o dono tem poucos projetos, e o visitante usa a lista do portfólio.
- Qualquer pessoa ainda cria, publica e apaga projetos e lê as mensagens de contato. As rotas do dono ganham login no módulo 08.
- O `citext` precisa existir no banco de produção, e o dublê imita a comparação sem maiúsculas, que só o banco confere de verdade.
