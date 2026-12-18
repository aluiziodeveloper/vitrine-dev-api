# 0008. Autenticação e segurança

- **Status:** aceita; o limite de produção é atualizado pela [0014](0014-producao-com-docker.md); o log do 401 e do 429 é atualizado pela [0015](0015-revisao-senior.md)
- **Data:** 2026-12-03

## Contexto

Até o módulo 07, qualquer pessoa que achasse o endereço da API criava, alterava, publicava e apagava projetos, e lia as mensagens de contato. Faltavam duas regras: só o dono altera o portfólio (RN06) e a senha do dono nunca fica guardada em texto (RN07). O login e o formulário de contato não tinham limite de tentativas (RNF03). E o site do portfólio, servido em outro endereço, não conseguia ler as respostas da API no navegador.

## Decisão

- **O pacote oficial de autenticação:** `@nestjs/authentication`, instalado com a versão exata (0.1.8), porque ainda não chegou à 1.0.
- **O dono é um `User`, criado pelo seed:** a tabela `users` guarda o e-mail, sem diferenciar maiúsculas, e o hash da senha. O seed cria o dono a partir de `OWNER_EMAIL` e `OWNER_PASSWORD`, e recusa uma senha com menos de 12 caracteres. A API não tem rota de cadastro.
- **A senha vira hash com scrypt:** o `PasswordHasher` do pacote gera um sal novo a cada hash. O `UsersService` nunca devolve o hash: o tipo `PublicUser` e o `omit` do Prisma o deixam de fora.
- **O login devolve um token de acesso JWT:** o `POST /auth/sign-in` responde `{ accessToken, expiresIn }`. O token é assinado com HS256 e o `JWT_SECRET` (pelo menos 32 caracteres), vale 15 minutos e leva `vitrine-dev-api` como emissor e público. Não há refresh token: passados os 15 minutos, o dono entra de novo.
- **A mesma resposta para e-mail e senha errados:** os dois casos devolvem 401 com `Invalid email or password`. O `verify` confere um hash falso quando o e-mail não existe, para o tempo de resposta não revelar quem está cadastrado.
- **Tudo fechado, menos o que é do visitante:** o guard global do pacote pede o token em toda rota. Só o `@Public()` abre uma rota: `GET /`, o portfólio, o envio de mensagem de contato e o login. Uma rota nova nasce fechada.
- **O token é conferido no banco a cada pedido:** o `JwtAuth` busca o dono pelo `sub` do token. Um dono apagado perde o acesso, mesmo com um token ainda válido.
- **O usuário atual na rota:** o `@CurrentUser()` entrega o `PublicUser`, e o `GET /auth/me` o devolve. A augmentation de `AuthenticationTypes` (`src/auth/auth.types.ts`) declara o tipo do usuário, e o compilador recusa uma chave que não existe, como `@CurrentUser('emial')`.
- **Limite de requisições por IP:** o `ThrottlerGuard` global aceita 100 pedidos por minuto em toda a API, e o `@Throttle` baixa para 5 por minuto no login e no envio de mensagem de contato (RNF03). Passado o limite, a resposta é 429 com o cabeçalho `Retry-After` e a mensagem `Too many requests, try again later`.
- **CORS só para o site:** o `enableCors` libera só a origem de `CORS_ORIGIN`. A variável é normalizada para a origem, então uma barra no fim não quebra a comparação do navegador.
- **Cabeçalhos de segurança com o helmet:** com os padrões dele. Ele também tira o `X-Powered-By`, que anunciava o Express.
- **A montagem fora dos módulos num lugar só:** o `setupApp` (`src/setup-app.ts`) aplica o helmet e o CORS, e é chamado pelo `main.ts` e pelo teste de ponta a ponta de segurança.

## Consequências

- O 401 do guard de autenticação e o 429 do limite não aparecem no log `[HTTP]`: os guards rodam antes do interceptor. A resposta leva o `requestId`, mas o dono não acha a linha dele no log.
- O token não pode ser cancelado: um token vazado vale até expirar, por no máximo 15 minutos. Também não há logout no servidor.
- Os contadores do limite ficam na memória: zeram quando a API reinicia e não se somam entre duas instâncias. Atrás de um proxy, o IP que conta é o do proxy, até a API confiar nele (módulo 14).
- O limite vale para quem desenvolve: rodar a coleção `requests/` duas vezes no mesmo minuto dá 429 no login.
- O CORS não protege a API. Ele só diz ao navegador quais sites podem ler as respostas: o pedido chega e é atendido do mesmo jeito, e o `curl` ou outro servidor leem tudo. Quem protege as rotas do dono é o guard.
- Os outros testes de ponta a ponta não chamam o `setupApp`; só o `security.e2e-spec.ts` confere o CORS e os cabeçalhos.
- Há um dono só, sem papéis. Um segundo usuário entraria pelo seed com o mesmo acesso.
