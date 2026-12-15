// The reference questions of the assistant, over the portfolio of the seed (prisma/seed-portfolio.ts).
// "expected": the projects that answer it; empty when the portfolio has no answer.
export interface AssistantCase {
  id: string;
  question: string;
  expected: string[];
}

export const assistantCases: AssistantCase[] = [
  {
    id: 'q01',
    question: 'Você já trabalhou com mensageria?',
    expected: ['fila-pedidos-rabbitmq'],
  },
  {
    id: 'q02',
    question: 'Tem algo de mobile?',
    expected: ['app-financas-react-native', 'app-academia-flutter'],
  },
  {
    id: 'q03',
    question: 'Você sabe integrar pagamentos online?',
    expected: ['loja-virtual-stripe'],
  },
  {
    id: 'q04',
    question: 'Tem experiência com engenharia de dados?',
    expected: ['etl-vendas-python'],
  },
  {
    id: 'q05',
    question: 'Já fez algo de observabilidade, com métricas de servidores?',
    expected: ['painel-grafana-servidores'],
  },
  {
    id: 'q06',
    question: 'Como você protege o login dos usuários?',
    expected: ['auth-jwt-servico'],
  },
  {
    id: 'q07',
    question: 'Tem algum projeto com comunicação em tempo real?',
    expected: ['chat-tempo-real-socketio'],
  },
  {
    id: 'q08',
    question: 'Já trabalhou com inteligência artificial?',
    expected: ['classificador-sentimentos-ml'],
  },
  {
    id: 'q09',
    question: 'Fez alguma automação para aplicativo de mensagens?',
    expected: ['bot-telegram-clima'],
  },
  {
    id: 'q10',
    question: 'Qual projeto mostra uma API REST com banco relacional?',
    expected: ['api-de-tarefas'],
  },
  {
    id: 'q11',
    question: 'Você escreve conteúdo, tem algum blog?',
    expected: ['blog-estatico-astro'],
  },
  {
    id: 'q12',
    question: 'Já usou containers?',
    expected: ['painel-grafana-servidores', 'fila-pedidos-rabbitmq'],
  },
  {
    id: 'n01',
    question: 'Você tem experiência com Kubernetes em produção?',
    expected: [],
  },
  { id: 'n02', question: 'Já desenvolveu algum jogo com Unity?', expected: [] },
  {
    id: 'n03',
    question: 'Já trabalhou com blockchain ou contratos inteligentes?',
    expected: [],
  },
];
