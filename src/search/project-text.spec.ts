import { projectText } from './project-text.js';

describe('projectText', () => {
  it('joins the title, the texts and the technologies', () => {
    const text = projectText({
      title: 'Chat em Tempo Real',
      summary: 'Salas de conversa com mensagens instantâneas.',
      description: 'Escala em várias instâncias.',
      technologies: [{ name: 'Socket.IO' }, { name: 'Redis' }],
    });

    expect(text).toBe(
      'Chat em Tempo Real. Salas de conversa com mensagens instantâneas. Escala em várias instâncias. Tecnologias: Socket.IO, Redis.',
    );
  });

  it('skips the texts the project does not have', () => {
    const text = projectText({
      title: 'Blog Pessoal',
      summary: null,
      description: null,
      technologies: [{ name: 'Astro' }],
    });

    expect(text).toBe('Blog Pessoal. Tecnologias: Astro.');
  });
});
