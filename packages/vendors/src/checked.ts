import {
  type EventName,
  type EventPerson,
  type EventProperties,
  eventPersonSchema,
  events,
} from '@app/contracts';

/** The event as the catalogue allows it. The error names the field, never its value. */
export function checked<Name extends EventName>(
  event: Name,
  who: EventPerson,
  properties: EventProperties<Name>,
) {
  const person = eventPersonSchema.safeParse(who);
  const sent = events[event].safeParse(properties);
  const [issue] = [...(person.error?.issues ?? []), ...(sent.error?.issues ?? [])];
  if (!person.success || !sent.success) {
    throw new Error(`Event ${event} refused: ${issue?.path.join('.') ?? ''} ${issue?.code ?? ''}`);
  }
  return { ...person.data, properties: sent.data };
}
