import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

describe('AssistantController', () => {
  let controller: AssistantController;
  const answer = vi.fn();

  beforeEach(async () => {
    answer.mockReset();
    const module = await Test.createTestingModule({
      controllers: [AssistantController],
      providers: [
        { provide: AssistantService, useValue: { answer } },
        { provide: ConfigService, useValue: { get: () => 'fake' } },
      ],
    }).compile();

    controller = module.get(AssistantController);
  });

  it('passes the question to the service', async () => {
    answer.mockResolvedValue({
      answerable: false,
      answer: 'Não encontrei isso no portfólio.',
      citations: [],
    });

    await controller.ask({ question: 'Sabe Kubernetes?' });

    expect(answer).toHaveBeenCalledWith('Sabe Kubernetes?');
  });
});
