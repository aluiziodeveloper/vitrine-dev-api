import { AiModule, AiService } from '@nestjs/ai';
import { type FakeAnswer, FakeModel, providerError } from '@nestjs/ai/testing';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ContactTriageService } from './contact-triage.service.js';

const text = 'Sou recrutadora e quero conversar sobre uma vaga de back-end.';

describe('ContactTriageService', () => {
  let service: ContactTriageService;
  let model: FakeModel;
  let answer: FakeAnswer;
  let ai: AiService;

  beforeEach(async () => {
    answer = {
      object: { category: 'proposal', summary: 'Recrutadora oferece vaga.' },
    };
    model = new FakeModel(() => answer);
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          models: { default: model },
          defaults: { retry: false },
        }),
      ],
      providers: [ContactTriageService],
    }).compile();

    service = module.get<ContactTriageService>(ContactTriageService);
    ai = module.get(AiService);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });

  it('sends the message as the prompt', async () => {
    await service.classify(text);

    expect(model.lastCall?.lastUserMessage).toBe(text);
  });

  it('returns the category and the summary', async () => {
    await expect(service.classify(text)).resolves.toEqual({
      category: 'proposal',
      summary: 'Recrutadora oferece vaga.',
    });
  });

  it('leaves the message unclassified when the category is not in the list (RN10)', async () => {
    answer = { object: { category: 'job', summary: 'Vaga.' } };

    await expect(service.classify(text)).resolves.toBeNull();
  });

  it('leaves the message unclassified when the model fails (RN09)', async () => {
    answer = providerError(500);

    await expect(service.classify(text)).resolves.toBeNull();
  });

  it('lets an error that is not from the model through: a bug must not hide', async () => {
    const bug = new TypeError('Cannot read properties of undefined');
    vi.spyOn(ai, 'generateObject').mockRejectedValueOnce(bug);

    await expect(service.classify(text)).rejects.toBe(bug);
  });
});
