# 0003. Módulos, controllers e services

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

No módulo 02, o controller de projetos guardava a lista, criava os projetos e respondia às requisições, tudo na mesma classe. Para testar uma regra, era preciso passar pelo HTTP. E, com tudo registrado no `AppModule`, cada parte nova do domínio, como as tecnologias e as mensagens de contato, ia se misturar às outras no mesmo lugar.

## Decisão

O código segue três regras:

- **Cada parte do domínio tem o seu módulo:** `ProjectsModule`, na pasta `src/projects`, com o controller, o service e os testes dele. O `AppModule` só importa os módulos.
- **O controller é fino:** ele lê a requisição, chama o service e escolhe o status e os cabeçalhos. Não guarda dados nem decide regras.
- **O service guarda as regras:** os dados, as regras de negócio e os erros do domínio, como a `NotFoundException`. Ele recebe o que precisa pelo construtor, pela injeção de dependência.

E toda regra de negócio nasce de um teste que falha, como a RN02, do slug.

## Consequências

- As regras são testadas direto no service, sem subir a API, e o teste roda em milissegundos.
- Trocar de onde vêm os dados, como a lista em memória pelo banco de dados no módulo 05, muda o service, e não o controller.
- Cada módulo novo repete a estrutura: mais arquivos, e o cuidado de registrar cada peça no módulo dela, e só nele.
