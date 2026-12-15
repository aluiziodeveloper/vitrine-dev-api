import { AiModelError } from '@nestjs/ai';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { ProjectChangedEvent } from '../projects/project-changed.event.js';
import { ProjectIndexListener } from './project-index.listener.js';
import type { ProjectIndexer } from './project-indexer.service.js';

const PROJECT_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';

describe('ProjectIndexListener', () => {
  let index: ReturnType<typeof vi.fn>;

  function listenerWith(aiModel: string) {
    const config = { get: () => aiModel } as unknown as ConfigService<
      Env,
      true
    >;
    return new ProjectIndexListener(
      { index } as unknown as ProjectIndexer,
      config,
    );
  }

  beforeEach(() => {
    index = vi.fn().mockResolvedValue(undefined);
  });

  it('indexes the project that changed', async () => {
    await listenerWith('fake').handle(new ProjectChangedEvent(PROJECT_ID));

    expect(index).toHaveBeenCalledWith(PROJECT_ID);
  });

  it('does not index when the AI is off', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    await listenerWith('off').handle(new ProjectChangedEvent(PROJECT_ID));

    expect(index).not.toHaveBeenCalled();
  });

  it('only logs when the model fails (RN09)', async () => {
    index.mockRejectedValue(new AiModelError([]));
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});

    await listenerWith('fake').handle(new ProjectChangedEvent(PROJECT_ID));

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(`Project ${PROJECT_ID} not indexed`),
    );
  });

  it('lets any other error through', async () => {
    index.mockRejectedValue(new Error('database is down'));

    await expect(
      listenerWith('fake').handle(new ProjectChangedEvent(PROJECT_ID)),
    ).rejects.toThrow('database is down');
  });

  it('waits for the indexing that already started before the app stops', async () => {
    let finish = () => {};
    index.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const listener = listenerWith('fake');
    void listener.handle(new ProjectChangedEvent(PROJECT_ID));

    let stopped = false;
    const stopping = listener.onModuleDestroy().then(() => (stopped = true));
    await Promise.resolve();
    expect(stopped).toBe(false);

    finish();
    await stopping;
    expect(stopped).toBe(true);
  });
});
