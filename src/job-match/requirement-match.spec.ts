import { provesRequirement } from './requirement-match.js';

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
});
