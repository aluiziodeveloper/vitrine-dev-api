# 0015. Revisão sênior

- **Status:** aceita
- **Data:** 2026-12-18

## Contexto

No fim do módulo 14, a Vitrine estava completa e verde: 179 testes unitários, 100 de ponta a ponta, CI, imagem publicada e produção com HTTPS. Uma revisão de ponta a ponta, com o olhar de quem mantém um sistema e não só de quem o constrói, procurou o que funcionava apenas no caminho feliz: entradas grandes, chamadas por outro caminho, desligamento no meio do trabalho, rotas sem teste e a cadeia de fornecimento (dependências, actions e imagem). Cada achado só virou correção depois de reproduzido; dois não se confirmaram e ficaram como teste de guarda.

## Decisão

- **O analisador de vagas com limites e palavra inteira:** a descrição aceita até 30 frases (400) e a extração, até 20 requisitos (422), antes de qualquer chamada ao modelo. Uma vaga de 121 frases levava 109,3 s e respondia 200; agora recebe 400 em 3,7 ms. Durante esse ataque, outro visitante esperou 9,8 s numa pergunta simples. Uma vaga realista de 30 frases leva 49,3 s. A evidência passou a casar por palavra inteira: numa vaga de "Go e Scala", a palavra "Go" casava com "Google", e a aderência era 100; agora é 0.
- **As ferramentas MCP e o índice coerentes com a API:** o limite de requisições passou a contar as chamadas de ferramenta MCP, e a busca pelo MCP tem o mesmo limite (10 por minuto) e a mesma checagem de IA ligada que a rota REST: a 11ª busca seguida dá erro, e com a IA desligada a resposta é "AI is turned off", não um resultado do índice velho. Apagar uma tecnologia emite a mudança de cada projeto ligado a ela, e o índice da busca se atualiza.
- **Desligamento limpo e log de toda resposta:** a triagem do contato espera o trabalho em andamento antes de a API fechar, como o índice já fazia. O log de acesso saiu do interceptor e foi para um middleware, que escreve no `finish` da resposta: o 401 dos guards, o 429 do limite e o 404 de uma rota que não existe (com `route=-`) agora aparecem, com o `requestId`. A hipótese de que o Prisma falharia num pedido em andamento durante o desligamento não se confirmou (o Prisma reconecta, e o pedido respondeu 200); o teste ficou como guarda.
- **Testes que provam:** um teste lê as 21 rotas do dono no `/docs-json` e confere 401 em todas, sem lista à mão: um `@Public()` esquecido no `DELETE /projects/:id` fez o teste falhar. O contrato do erro confere o formato do `requestId`, e o CORS expõe `Location`, `Retry-After` e `X-Request-Id` ao site. Saíram os testes que só conferiam "should be defined" e o par `AppController`/`AppService`, que não servia a nenhuma rota real. A meta de cobertura vale para cada service, não para a média.
- **A CI com o menor privilégio:** permissões por job; a publicação num job à parte, só na `main` e só depois das verificações; cada action fixada pelo commit da versão; `concurrency` e `timeout-minutes`. As dependências de produção passam pelo `npm audit` (alto ou crítico reprova). A imagem publicada leva a lista de pacotes (SBOM) e a proveniência, atestada com o `attest-build-provenance`, e a CI confere que as camadas publicadas são as mesmas que passaram nos testes. O CodeQL analisa o código em todo PR. O Dependabot propõe atualizações toda semana (npm, actions e a imagem base, fixada pelo digest). O `actionlint` achou uma variável sem uso no teste de fumaça do módulo 14.
- **A produção endurecida:** o site ganhou uma CSP: num Chromium de verdade, o site e o contato funcionam sem nenhuma violação, e um `<script>` injetado é barrado (sem a CSP, ele rodava). O banco fica numa rede interna, sem saída para a internet; só a rede do Ollama sai, para baixar os modelos. Os logs giram em 3 arquivos de 10 MB por serviço. O Ollama tem limite de memória (`OLLAMA_MEMORY`, `6g`): sem limite, ele chegou a 6,92 GiB numa análise de vaga; com 6 GB, os três modelos carregados responderam. O backup confere o arquivo com `pg_restore --list` antes de guardá-lo e mantém os 7 mais novos.
- **O repositório de portfólio:** licença MIT, `SECURITY.md` com o aviso privado de falhas ligado no GitHub, modelo de PR, o README com o diagrama da arquitetura e a tabela das variáveis, e o `package.json` com descrição, autor, licença e versão mínima do Node.

## Consequências

- **Atualiza o ADR 0007:** o log de acesso é do `AccessLogMiddleware`, não mais do `ResponseTimeInterceptor`, e registra também as respostas que não chegam a um controller.
- **Atualiza o ADR 0008:** o 401 e o 429 aparecem no log, com o `requestId`.
- **Atualiza o ADR 0011:** a CI ganhou auditoria, CodeQL, job de publicação separado, proveniência e Dependabot.
- **Atualiza o ADR 0013:** a vaga tem teto de 30 frases, o que limita o custo de uma chamada por frase; e cada chamada de ferramenta MCP conta no limite.
- **Atualiza o ADR 0014:** rede interna, logs com rotação, memória do Ollama limitada e backup conferido, com retenção.
- O `effect` que o Prisma 7.10.1 traz tinha uma falha alta de ReDoS (GHSA-7589-6fvf-x4pw); a única saída que o npm sugeria era voltar ao Prisma 6.12.0. O `overrides` fixa o `effect` 3.22.6, que corrige a falha, e o Prisma gerou o cliente e leu as migrations com ele. O `overrides` sai quando o Prisma trouxer uma versão corrigida.
- O `@nestjs/mau`, que o projeto não usava, saiu com 49 pacotes e levou 5 das 7 falhas da auditoria completa, entre elas as 2 altas (no `undici`). O `npm audit fix` sugerido depois piorava o quadro (de 2 falhas baixas para 2 altas, no `minimatch` da Nest CLI) e não foi aplicado; as 2 baixas, só de desenvolvimento, ficaram.
- Uma vaga com mais de 30 frases é recusada; quem precisar analisar uma maior resume antes.
- Os majors que o Dependabot abre (Helmet 9, Vitest 5) ficam com o dono. O `vitest` e o `@vitest/coverage-v8` vieram em PRs separados e os dois falharam no `npm ci`; agora andam no mesmo grupo. Juntos, na versão 5, os testes passaram localmente.
- A CSP vale para o site; a da API vem do Helmet (módulo 08). Mudar o site para carregar algo de outro endereço pede mudar a CSP no `Caddyfile`.
- Num host com muitas redes Docker, uma rede nova pode falhar com "all predefined address pools have been fully subnetted": a produção cria três. A saída é apagar redes paradas que não servem mais, ou dar faixas ao Docker (`default-address-pools`).
- O Ollama divide a máquina entre os pedidos, e uma análise de vaga ainda leva dezenas de segundos: o teto de frases reduz a espera dos outros visitantes, não a elimina.
- **Limites conhecidos, para o próximo passo:** a API não confere, na subida, se o modelo de embedding gera vetores de 768 dimensões, o tamanho da coluna; cada arquivo de teste de ponta a ponta apaga e recria os próprios dados, em vez de usar fixtures compartilhadas; os contêineres não são `read_only`; as migrations rodam na subida da API, o que só serve a uma instância (com mais de uma, viram um serviço à parte).
- Ao fim do módulo, 176 testes unitários e 119 de ponta a ponta. Menos unitários que no módulo 14, porque saíram os que não conferiam nada.
