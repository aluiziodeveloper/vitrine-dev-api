# Segurança

## Como avisar de uma falha

Encontrou uma falha de segurança? **Não abra uma issue pública**: ela mostraria a falha a todo mundo antes da correção.

Use o aviso privado do GitHub: aba **Security** deste repositório, **Report a vulnerability**. Conte o que encontrou, como reproduzir e o que alguém poderia fazer com isso. Eu respondo assim que puder e aviso quando a correção estiver no ar.

## Versão coberta

Só a versão da branch `main`, que é a que vai para a produção (a imagem `ghcr.io/aluiziodeveloper/vitrine-dev-api:latest`).

## O que o projeto já faz

- As dependências de produção passam pelo `npm audit` em todo PR, e o Dependabot propõe as atualizações toda semana.
- O CodeQL analisa o código em todo PR e uma vez por semana.
- Toda imagem publicada tem a proveniência atestada: `gh attestation verify oci://ghcr.io/aluiziodeveloper/vitrine-dev-api@<digest> --owner aluiziodeveloper` confere que ela saiu da CI deste repositório.
- Os segredos ficam no `.env.production`, que o Git ignora; o repositório só tem o `.env.production.example`, sem valores.
