import { provesRequirement, splitSentences } from './requirement-match.js';

describe('provesRequirement', () => {
  const text =
    'Processamento Assíncrono de Pedidos. Microsserviços que trocam eventos por filas. Tecnologias: NestJS, RabbitMQ, Docker.';

  it('finds the requirement in the text, in any case', () => {
    expect(provesRequirement(text, 'rabbitmq')).toBe(true);
    expect(provesRequirement(text, ' NestJS ')).toBe(true);
  });

  it('ignores accents', () => {
    expect(provesRequirement(text, 'microsservicos')).toBe(true);
    expect(provesRequirement('Mensageria com filas.', 'mensagéria')).toBe(true);
  });

  it('does not take a related word for the requirement', () => {
    expect(provesRequirement(text, 'Kafka')).toBe(false);
    expect(provesRequirement(text, 'mensageria')).toBe(false);
  });

  it('does not take a piece of a word for the requirement', () => {
    expect(provesRequirement('Login com o Google.', 'Go')).toBe(false);
    expect(provesRequirement('Um chat escalável.', 'Scala')).toBe(false);
    expect(provesRequirement('Tecnologias: JavaScript.', 'Java')).toBe(false);
  });

  it('finds a requirement with symbols or more than one word', () => {
    expect(provesRequirement('Tecnologias: Node.js, Express.', 'node.js')).toBe(
      true,
    );
    expect(
      provesRequirement('Com testes automatizados.', 'testes automatizados'),
    ).toBe(true);
    expect(provesRequirement('Feito em Go.', 'Go')).toBe(true);
  });
});

describe('splitSentences', () => {
  it('splits the text at the end of each sentence and at line breaks', () => {
    expect(
      splitSentences(
        'Vaga: back-end. Requisitos: NestJS, PostgreSQL.\nDiferencial: Kubernetes!',
      ),
    ).toEqual([
      'Vaga: back-end.',
      'Requisitos: NestJS, PostgreSQL.',
      'Diferencial: Kubernetes!',
    ]);
  });

  it('keeps a sentence without a final period', () => {
    expect(splitSentences('  NestJS e Docker  ')).toEqual(['NestJS e Docker']);
  });
});
