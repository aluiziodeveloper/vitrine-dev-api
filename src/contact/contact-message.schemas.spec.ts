import { createContactMessageSchema } from './contact-message.schemas.js';

const valid = {
  name: 'Ana Souza',
  email: 'ana@exemplo.com',
  message: 'Vi o seu portfólio e quero conversar sobre uma vaga.',
};

const accepts = (input: object) =>
  createContactMessageSchema.safeParse({ ...valid, ...input }).success;

describe('createContactMessageSchema', () => {
  it('accepts a complete message', () => {
    expect(accepts({})).toBe(true);
  });

  it('requires a name', () => {
    expect(accepts({ name: '   ' })).toBe(false);
  });

  it('requires a valid e-mail', () => {
    expect(accepts({ email: 'ana@' })).toBe(false);
  });

  it('accepts a text from 10 to 2,000 characters', () => {
    expect(accepts({ message: 'a'.repeat(9) })).toBe(false);
    expect(accepts({ message: 'a'.repeat(10) })).toBe(true);
    expect(accepts({ message: 'a'.repeat(2000) })).toBe(true);
    expect(accepts({ message: 'a'.repeat(2001) })).toBe(false);
  });
});
