# 0014. Produção com Docker

- **Status:** aceita; a rede, os logs, a memória e o backup são atualizados pela [0015](0015-revisao-senior.md)
- **Data:** 2026-12-15

## Contexto

A Vitrine precisava sair da pasta de desenvolvimento e rodar como produção: com os segredos fora do código, o banco atualizado sem passo manual, HTTPS, o site do portfólio, backup, e uma imagem que qualquer máquina baixa. Sem depender de nenhuma conta além do GitHub, nem de uma plataforma que não roda um modelo de IA. Os ADRs 0008 e 0009 deixaram dois limites apontando para essa etapa: o IP do proxy no limite de requisições, e a IA desligada numa plataforma gratuita.

## Decisão

- **Saúde em duas rotas:** `GET /health` (o processo responde) e `GET /health/ready` (o banco responde), com o `@nestjs/terminus`. O 503 da prontidão diz só "Not ready: database"; o detalhe fica no log.
- **A imagem em dois estágios:** o primeiro compila, o segundo leva só o `dist`, as dependências de produção e o que as migrations pedem. O `.dockerignore` deixa de fora os `.env`, o `.git` e os testes, e roda como o usuário `node`, com `HEALTHCHECK` no `/health`. A primeira imagem tinha 1,49 GB e levava o `.env`; a de dois estágios, 571 MB, sem segredo. Com o motor das migrations, 618 MB.
- **Parada limpa:** `enableShutdownHooks`, e o `exec` no `CMD`, para o Node receber o SIGTERM. O `docker stop` caiu de 10,5 s, com código 137, para 0,38 s, com código 0.
- **As migrations na subida:** o contêiner roda `prisma migrate deploy` antes da API. A CI sobe a imagem num banco vazio e espera a prontidão (teste de fumaça).
- **Um compose de produção** (`compose.prod.yaml`, projeto `vitrine-producao`): a API, o PostgreSQL e o Ollama sem portas na máquina; um serviço que baixa os modelos e termina; os segredos no `.env.production`, ignorado pelo Git, com `${VAR:?}` para recusar a subida sem eles. O dono é criado por um script só dele (`dist/scripts/create-owner.js`), porque a imagem não leva o seed.
- **O Caddy na frente** (`caddy:2.11.9-alpine`): a única porta, `https://localhost:8443`, com `tls internal` (uma autoridade local). A API confia em um proxy (`TRUST_PROXY=1`) e conta cada visitante pelo `X-Forwarded-For` que o Caddy acrescenta. O Caddy serve também o site do portfólio, na mesma origem da API: um arquivo do site vai para o site, o resto vai para a API, e os arquivos ocultos, como o `.git`, ficam de fora.
- **Backup e restauração por script:** `scripts/backup.sh` (`pg_dump` no formato custom, só para o dono do arquivo) e `scripts/restore.sh` (numa transação só, com a API parada, que volta em qualquer caso). Provado apagando o volume do banco e restaurando.
- **A imagem publicada pela CI:** no push da `main`, a mesma imagem que passou nas verificações e no teste de fumaça vai para o GitHub Container Registry, com o `GITHUB_TOKEN`, como `latest` e `sha-<commit>`. A produção roda essa imagem (`API_IMAGE`), sem build na máquina.

## Consequências

- **Substitui o limite do ADR 0008 sobre o proxy:** atrás do Caddy, cada visitante tem o próprio limite. Seis tentativas de login com um IP inventado no `X-Forwarded-For` levaram 429 na sexta. O número de proxies tem de bater com o caminho real: com `TRUST_PROXY=1` e sem proxy, o cabeçalho inventado escapou do limite em 8 de 8 tentativas, e por isso o desenvolvimento fica com 0.
- **Substitui o limite do ADR 0009 sobre a IA em produção:** a produção roda o Ollama ao lado da API, com os modelos baixados uma vez num volume. Numa máquina sem memória para eles, `AI_MODEL=off` desliga a IA, e as rotas de IA respondem 503, como antes.
- Tudo roda numa máquina só: sem réplica do banco nem da API. Os contadores do limite seguem na memória, como diz o ADR 0008, o que só funciona com uma instância.
- O certificado é de uma autoridade local: cada navegador e cada máquina precisam confiar nela. Num servidor com domínio próprio, o endereço do `Caddyfile` vira o domínio, e o Caddy pede um certificado público.
- O backup fica no mesmo disco do banco. Copiar os backups para outro lugar, com criptografia, fica com o dono.
- O `latest` anda a cada merge; voltar uma versão é trocar o `API_IMAGE` pela tag `sha-` de um commit antigo.
- A imagem é só `linux/amd64`, a arquitetura da CI.
- Na primeira publicação, o registro criou o pacote e negou o push (`denied`); rodar o job de novo publicou. As publicações seguintes passaram de primeira.
