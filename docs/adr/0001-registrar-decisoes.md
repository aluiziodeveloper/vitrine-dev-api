# 0001. Registrar as decisões do projeto

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

Daqui a alguns meses, ao abrir este código, vou querer saber por que escolhi o Prisma, por que a IA roda na minha máquina e por que toda mudança passa por um pull request. Quem visitar o repositório, como alguém que está avaliando o meu portfólio, vai querer saber o mesmo. A memória não guarda esses motivos, e o código só mostra o que foi feito, não o porquê.

## Decisão

Cada decisão importante do projeto vira um ADR (_Architecture Decision Record_, registro de decisão de arquitetura) em `docs/adr/`, um arquivo por decisão, numerado em sequência. Todo ADR tem três partes:

- **Contexto:** o problema e o que estava em jogo.
- **Decisão:** o que foi escolhido, numa frase direta.
- **Consequências:** o que melhora e o que fica mais difícil.

Um ADR aceito não é reescrito. Se a decisão mudar, um ADR novo substitui o antigo, e o antigo ganha o status "substituída pela 00NN".

## Consequências

- O histórico das escolhas fica no próprio repositório, ao lado do código.
- Quem chega ao projeto entende os motivos lendo poucos arquivos curtos.
- Toda decisão importante passa a pedir um ADR no mesmo pull request que a coloca em prática.
