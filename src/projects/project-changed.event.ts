export const PROJECT_CHANGED = 'project.changed';

// Created, edited, published or unpublished: what the search knows about it may be old.
export class ProjectChangedEvent {
  constructor(readonly id: string) {}
}
