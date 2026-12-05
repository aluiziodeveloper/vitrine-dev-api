import { AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AiStatusController } from './ai-status.controller.js';
import { AiStatusService } from './ai-status.service.js';

describe('AiStatusController', () => {
  let controller: AiStatusController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({ models: { default: new FakeModel(['ok']) } }),
      ],
      controllers: [AiStatusController],
      providers: [AiStatusService, ConfigService],
    }).compile();

    controller = module.get<AiStatusController>(AiStatusController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
