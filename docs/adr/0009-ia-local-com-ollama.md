# 0009. IA local com Ollama

- **Status:** aceita; o limite de produção é atualizado pela [0014](0014-producao-com-docker.md)
- **Data:** 2026-12-05

## Contexto

A Vitrine ganhou duas tarefas para um modelo de linguagem: escrever o rascunho da descrição de um projeto a partir de anotações soltas e fazer a triagem das mensagens de contato. O modelo roda na máquina de quem desenvolve, sem custo de créditos e sem mandar os dados para fora. Um modelo pequeno, em CPU, demora segundos, às vezes erra o formato, inventa fatos e pode estar desligado. Faltavam três regras: texto da IA é sempre rascunho (RN08), IA lenta ou fora do ar não derruba a API (RN09) e resposta fora do formato é descartada (RN10).

## Decisão

- **O Ollama no Docker Compose:** a imagem `ollama/ollama:0.40.19`, na porta 11434, com os modelos num volume próprio. O modelo do curso é o `qwen3:1.7b`; com pouca memória, o `gemma3:1b`.
- **O pacote oficial de IA:** `@nestjs/ai` 1.0, sobre o AI SDK (`ai` 7), com o `@nestjs/resilience` para prazo e novas tentativas. O Ollama entra pela API compatível com a da OpenAI (`@ai-sdk/openai-compatible`).
- **O modelo escolhido por configuração:** o `createAiOptions` (`src/ai/ai-options.ts`) lê `AI_MODEL`. Com `fake`, o padrão, entra o dublê `FakeModel`, que responde com os objetos de `src/ai/fake-answers.ts`, pelo nome do schema. Com o nome de um modelo, entra o Ollama de `OLLAMA_URL`. Quem chama a IA só conhece o `AiService`.
- **Duas opções do provider são obrigatórias:** `supportsStructuredOutputs: true`, sem a qual o provider nem envia o JSON Schema e o modelo inventa as chaves; e `reasoningEffort: 'none'`, sem a qual o qwen3 gasta centenas de tokens raciocinando antes de responder.
- **A resposta tem schema Zod:** o `generateObject` envia o JSON Schema ao Ollama e valida a resposta com o mesmo schema. Cada `.describe()` vai junto, como instrução para o modelo.
- **O rascunho não grava nada (RN08):** o `POST /projects/drafts` recebe as anotações e devolve título, descrição, resumo e tecnologias. O dono revisa, corrige e cria ou altera o projeto pelas rotas de sempre. O projeto ganhou a coluna `description`.
- **Resposta fora do schema vira 502 (RN10):** o `ErrorResponseFilter` traduz o `AiOutputError` pelo `aiErrorToHttpException` e registra a resposta do modelo num aviso.
- **Prazo e plano B (RN09):** cada chamada tem `AI_TIMEOUT_SECONDS` de prazo (60 por padrão) e uma nova tentativa. Esgotadas as duas, o `AiModelError` vira 503. Com `AI_MODEL=off`, o `AiAvailableGuard` responde 503 antes de chamar o modelo, nas rotas de IA.
- **A triagem em segundo plano:** o `ContactService` grava a mensagem, emite o evento `contact-message.created` e responde. O `ContactTriageListener` (`@OnEvent`, do `@nestjs/event-emitter`) chama o modelo e grava a categoria (`proposal`, `question`, `compliment` ou `spam`) e o resumo. Se o modelo falhar ou responder fora da lista, a mensagem fica sem classificação (`category` nulo). O dono filtra a caixa com `?category=`, inclusive `unclassified`.
- **Os testes nunca dependem do modelo:** os unitários usam o `FakeModel`, e os de ponta a ponta forçam `AI_MODEL=fake` no `vitest.config.e2e.ts`. A CI não sobe o Ollama.

## Consequências

- As respostas mudam a cada chamada e o modelo inventa: um resumo afirmou um filtro por data que as anotações diziam faltar. O dono sempre lê antes de aprovar.
- Errar a categoria não é erro de formato: a resposta passa no schema e está errada. A triagem ajuda a ordenar a caixa; não decide nada sozinha.
- Um limite apertado no schema corta o texto no meio da palavra, porque o Ollama obedece ao `maxLength` enquanto gera. O resumo do rascunho aceita até 500 caracteres, e o dono o ajusta aos 280 do projeto.
- O evento vive na memória do processo: se a API cair entre a gravação e a triagem, a mensagem fica sem classificação, e nada tenta de novo.
- A triagem em segundo plano termina depois da resposta: um teste que confere a categoria espera com o `vi.waitFor`.
- Em produção, o modelo precisa de memória: numa máquina sem memória para ele, a API sobe com `AI_MODEL=off` e responde 503 nas rotas de IA (módulo 14).
- O dublê vem do `@nestjs/ai/testing` e vai junto no build, porque é ele que roda quando `AI_MODEL=fake`.
