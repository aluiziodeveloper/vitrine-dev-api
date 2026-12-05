import { AiModelError, AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { Test, TestingModule } from '@nestjs/testing';
import { AiStatusService } from './ai-status.service.js';

describe('AiStatusService', () => {
  let service: AiStatusService;
  let model: FakeModel;

  beforeEach(async () => {
    model = new FakeModel(['ok']);
    const module: TestingModule = await Test.createTestingModule({
      imports: [AiModule.forRoot({ models: { default: model } })],
      providers: [AiStatusService],
    }).compile();

    service = module.get<AiStatusService>(AiStatusService);
  });

  it('asks the model for a short answer', async () => {
    await service.check();

    expect(model.lastCall?.lastUserMessage).toBe(
      'Responda apenas com a palavra ok.',
    );
  });

  it('reports which model answered and what it said', async () => {
    const status = await service.check();

    expect(status).toEqual({
      provider: 'fake',
      model: 'fake-model',
      answer: 'ok',
      outputTokens: 10,
      ms: expect.any(Number),
    });
  });

  it('gives up on a model slower than the timeout', async () => {
    const slow = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          models: { default: new FakeModel([{ text: 'ok', delay: 500 }]) },
          defaults: { timeout: '50ms', retry: false },
        }),
      ],
      providers: [AiStatusService],
    }).compile();

    await expect(slow.get(AiStatusService).check()).rejects.toThrow(
      AiModelError,
    );
  });
});
