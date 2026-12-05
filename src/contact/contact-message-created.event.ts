export const CONTACT_MESSAGE_CREATED = 'contact-message.created';

export class ContactMessageCreatedEvent {
  constructor(
    readonly id: string,
    readonly text: string,
  ) {}
}
