import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { createSession, recordEvent } from './repository';
beforeEach(async () => {
  await db.delete();
  await db.open();
});
describe('repository', () => {
  it('records repeat presses separately', async () => {
    const session = await createSession();
    await recordEvent({ sessionId: session.id, kind: 'birth-event', label: 'Crown' });
    await recordEvent({ sessionId: session.id, kind: 'birth-event', label: 'Crown' });
    expect(await db.events.count()).toBe(2);
  });
  it('queues each local write for sync', async () => {
    const session = await createSession();
    await recordEvent({ sessionId: session.id, kind: 'birth-event', label: 'Birth' });
    expect(await db.outbox.count()).toBe(2);
  });
});
