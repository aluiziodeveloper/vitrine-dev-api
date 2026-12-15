import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

describe('SearchController', () => {
  let controller: SearchController;
  const search = vi.fn();

  beforeEach(async () => {
    search.mockReset();
    const module = await Test.createTestingModule({
      controllers: [SearchController],
      providers: [
        { provide: SearchService, useValue: { search } },
        { provide: ConfigService, useValue: { get: () => 'fake' } },
      ],
    }).compile();

    controller = module.get(SearchController);
  });

  it('passes the text and the limit to the service', async () => {
    search.mockResolvedValue([]);

    await controller.search({ q: 'app de celular', limit: 3 });

    expect(search).toHaveBeenCalledWith('app de celular', 3);
  });
});
