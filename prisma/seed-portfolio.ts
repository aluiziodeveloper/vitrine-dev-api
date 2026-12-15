// A fictitious portfolio (module 12): published projects, so the semantic search has
// something to find. Their vectors come from POST /projects/reindex.
export const portfolioProjects = [
  {
    slug: 'app-financas-react-native',
    title: 'Controle Financeiro no Celular',
    summary:
      'Aplicativo para Android e iOS que registra gastos e receitas, separa por categoria e mostra gráficos do mês. Funciona sem internet e sincroniza depois.',
    published: true,
    technologies: ['React Native', 'Expo', 'SQLite', 'TypeScript'],
  },
  {
    slug: 'etl-vendas-python',
    title: 'Pipeline de Dados de Vendas',
    summary:
      'Extrai planilhas de vendas de três lojas, limpa e padroniza os dados, e carrega num data warehouse todas as noites. Agendamento e alertas quando uma carga falha.',
    published: true,
    technologies: ['Python', 'pandas', 'Apache Airflow', 'PostgreSQL'],
  },
  {
    slug: 'bot-telegram-clima',
    title: 'Bot de Previsão do Tempo',
    summary:
      'Bot de Telegram que responde a previsão do tempo da cidade do usuário e manda um aviso de manhã quando vai chover. Consome uma API pública de clima.',
    published: true,
    technologies: ['Node.js', 'Telegraf', 'Telegram Bot API'],
  },
  {
    slug: 'painel-grafana-servidores',
    title: 'Painel de Monitoramento de Servidores',
    summary:
      'Coleta CPU, memória, disco e latência de servidores e mostra em painéis com alertas por e-mail. Tudo sobe com um arquivo de containers.',
    published: true,
    technologies: ['Grafana', 'Prometheus', 'Docker', 'Docker Compose'],
  },
  {
    slug: 'auth-jwt-servico',
    title: 'Serviço de Autenticação',
    summary:
      'Serviço de login com senha guardada em hash, token de acesso de curta duração, refresh token, bloqueio após tentativas erradas e recuperação de senha por e-mail.',
    published: true,
    technologies: ['Express', 'JWT', 'bcrypt', 'Redis'],
  },
  {
    slug: 'loja-virtual-stripe',
    title: 'Loja Virtual de Camisetas',
    summary:
      'E-commerce com catálogo, carrinho e checkout com cartão de crédito pelo Stripe em modo de teste. Webhook confirma o pagamento e baixa o estoque.',
    published: true,
    technologies: ['Next.js', 'Stripe', 'PostgreSQL', 'Tailwind CSS'],
  },
  {
    slug: 'fila-pedidos-rabbitmq',
    title: 'Processamento Assíncrono de Pedidos',
    summary:
      'Microsserviços que trocam eventos de pedido por filas: o pedido é aceito na hora e a nota, o estoque e o e-mail são processados em segundo plano, com nova tentativa e fila de mensagens mortas.',
    published: true,
    technologies: ['NestJS', 'RabbitMQ', 'Docker', 'TypeScript'],
  },
  {
    slug: 'blog-estatico-astro',
    title: 'Blog Pessoal',
    summary:
      'Blog com artigos escritos em Markdown, páginas geradas na publicação, busca, feed RSS e nota máxima no Lighthouse. Publicado no GitHub Pages.',
    published: true,
    technologies: ['Astro', 'Markdown', 'GitHub Pages'],
  },
  {
    slug: 'chat-tempo-real-socketio',
    title: 'Chat em Tempo Real',
    summary:
      'Salas de conversa com mensagens instantâneas, indicador de "digitando", lista de quem está online e histórico. Escala em várias instâncias com um adaptador compartilhado.',
    published: true,
    technologies: ['Socket.IO', 'React', 'Redis', 'Node.js'],
  },
  {
    slug: 'classificador-sentimentos-ml',
    title: 'Classificador de Avaliações',
    summary:
      'Modelo de aprendizado de máquina treinado com avaliações de clientes que diz se o comentário é positivo, neutro ou negativo, servido por uma API.',
    published: true,
    technologies: ['Python', 'scikit-learn', 'FastAPI'],
  },
  {
    slug: 'app-academia-flutter',
    title: 'App de Treinos',
    summary:
      'Aplicativo de celular com fichas de treino, cronômetro de descanso, histórico de cargas e lembretes. Login com conta do Google e dados na nuvem.',
    published: true,
    technologies: ['Flutter', 'Dart', 'Firebase'],
  },
];
