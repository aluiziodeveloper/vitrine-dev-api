import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { JobMatchController } from './job-match.controller.js';
import { JobMatchService } from './job-match.service.js';

describe('JobMatchController', () => {
  let controller: JobMatchController;
  const match = vi.fn();

  beforeEach(async () => {
    match.mockReset();
    const module = await Test.createTestingModule({
      controllers: [JobMatchController],
      providers: [
        { provide: JobMatchService, useValue: { match } },
        { provide: ConfigService, useValue: { get: () => 'fake' } },
      ],
    }).compile();

    controller = module.get(JobMatchController);
  });

  it('passes the job description to the service', async () => {
    match.mockResolvedValue({ fit: 0, requirements: [], summary: '' });

    await controller.match({ description: 'Vaga: NestJS e PostgreSQL.' });

    expect(match).toHaveBeenCalledWith('Vaga: NestJS e PostgreSQL.');
  });
});
