# Glossário da Vitrine Dev

Os termos do projeto em português, como aparecem nas conversas e na documentação, e o nome correspondente no código, em inglês. Um termo novo entra aqui no mesmo pull request que o cria no código.

| Termo               | No código           | O que é                                                                                                                                              |
| ------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitrine             | `vitrine-dev-api`   | A API do portfólio: guarda os projetos, as tecnologias e as mensagens de contato                                                                     |
| Dono                | `User`              | A pessoa dona do portfólio; a única que cria, altera e publica. Entra com e-mail e senha, criados pelo seed                                          |
| Visitante           | —                   | Quem acessa o portfólio sem login; só lê o que está publicado e envia mensagens                                                                      |
| Portfólio           | `portfolio`         | A parte pública da Vitrine: os projetos publicados, como o visitante os vê                                                                           |
| Rota pública        | `@Public()`         | Rota que o visitante usa sem login: o portfólio, o envio de mensagem de contato e o próprio login                                                    |
| Token de acesso     | `accessToken`       | O que o login devolve ao dono: um JWT que vale 15 minutos e vai no cabeçalho `Authorization: Bearer`                                                 |
| Documentação da API | `/docs`             | A página que descreve as rotas, os corpos, as respostas e os erros, gerada do código; o JSON fica em `/docs-json`                                    |
| Banco dos testes    | `TEST_DATABASE_URL` | O banco `vitrine_test`, onde os testes de ponta a ponta apagam e gravam dados; o banco de desenvolvimento fica intacto                               |
| Cobertura           | `test:cov`          | A parte do código que os testes unitários executam; nos services, a meta é 80%, e a CI fica vermelha abaixo disso                                    |
| Projeto             | `Project`           | Um trabalho do dono, com título, resumo, descrição e tecnologias                                                                                     |
| Título              | `title`             | O nome do projeto, como aparece no portfólio; de 1 a 100 caracteres                                                                                  |
| Resumo              | `summary`           | Uma frase sobre o projeto, de até 280 caracteres; pode faltar enquanto ele é rascunho                                                                |
| Descrição           | `description`       | O texto mais longo sobre o projeto, de até 2.000 caracteres; opcional                                                                                |
| Slug                | `slug`              | O nome do projeto no endereço, como `api-de-tarefas`: minúsculas, sem acento, com hífen; único, e `projeto` quando o título não tem letra nem número |
| Publicar            | `publish`           | Tornar um projeto visível para o visitante; exige resumo e pelo menos uma tecnologia                                                                 |
| Despublicar         | `unpublish`         | Voltar um projeto publicado a rascunho; ele perde o destaque                                                                                         |
| Rascunho            | `draft`             | Projeto ainda não publicado                                                                                                                          |
| Rascunho da IA      | `ProjectDraft`      | Título, descrição, resumo e tecnologias sugeridos pela IA a partir das anotações do dono; nada é gravado até o dono aprovar                          |
| Destaque            | `featured`          | Projeto mostrado primeiro no portfólio; no máximo três, e destacar o quarto tira o destaque do mais antigo                                           |
| Tecnologia          | `Technology`        | Ferramenta usada num projeto, como NestJS ou PostgreSQL; o nome é único, sem diferenciar maiúsculas                                                  |
| Mensagem de contato | `ContactMessage`    | O que o visitante envia pelo formulário do portfólio: nome, e-mail válido e texto de 10 a 2.000 caracteres                                           |
| Arquivar            | `archive`           | Tirar uma mensagem de contato da caixa de entrada, sem apagar                                                                                        |
| Triagem             | `triage`            | A classificação da mensagem de contato feita pela IA, em segundo plano: proposta, dúvida, elogio ou spam, com um resumo de uma linha                 |
| Sem classificação   | `unclassified`      | A mensagem de contato que a IA não classificou: o modelo falhou, demorou ou respondeu fora da lista. O dono lê do mesmo jeito                        |
