import type { BirthSession, EventRecord, TimerInterval } from '@amazapp/contracts';
import { db, installation } from './db';
export interface ActionInput {
  sessionId: string;
  kind: EventRecord['kind'];
  label: string;
  details?: Record<string, unknown>;
  occurredAt?: number;
}
export async function createSession(label = '') {
  const now = Date.now();
  const session: BirthSession = {
    id: crypto.randomUUID(),
    installationId: await installation(),
    label: label || undefined,
    createdAt: now,
    updatedAt: now,
    status: 'active',
    revision: 1,
  };
  await db.transaction('rw', db.sessions, db.outbox, async () => {
    await db.sessions.add(session);
    await enqueue('session', session.id, session.id, 'put', session, session.revision);
  });
  return session;
}
export async function recordEvent(input: ActionInput) {
  const event: EventRecord = {
    id: crypto.randomUUID(),
    sessionId: input.sessionId,
    kind: input.kind,
    label: input.label,
    details: input.details ?? {},
    occurredAt: input.occurredAt ?? Date.now(),
    revision: 1,
  };
  await db.transaction('rw', db.events, db.outbox, async () => {
    await db.events.add(event);
    await enqueue('event', event.id, input.sessionId, 'put', event, 1);
  });
  return event;
}
export async function startInterval(
  sessionId: string,
  type: TimerInterval['type'],
  label?: string,
) {
  const now = Date.now();
  const row: TimerInterval = {
    id: crypto.randomUUID(),
    sessionId,
    type,
    label,
    startedAt: now,
    status: 'active',
    revision: 1,
  };
  await db.transaction('rw', db.intervals, db.outbox, async () => {
    await db.intervals.add(row);
    await enqueue('interval', row.id, sessionId, 'put', row, 1);
  });
  return row;
}
export async function startResuscitationTimer(sessionId: string) {
  const now = Date.now();
  const interval: TimerInterval = {
    id: crypto.randomUUID(),
    sessionId,
    type: 'resuscitation',
    label: 'Resuscitation timer',
    startedAt: now,
    status: 'active',
    revision: 1,
  };
  const event: EventRecord = {
    id: crypto.randomUUID(),
    sessionId,
    kind: 'resuscitation-start',
    label: 'Resuscitation timer start',
    details: {},
    occurredAt: now,
    revision: 1,
  };
  await db.transaction('rw', db.intervals, db.events, db.outbox, async () => {
    await db.intervals.add(interval);
    await db.events.add(event);
    await enqueue('interval', interval.id, sessionId, 'put', interval, 1);
    await enqueue('event', event.id, sessionId, 'put', event, 1);
  });
  return interval;
}
export async function stopInterval(id: string) {
  const current = await db.intervals.get(id);
  if (!current || current.status !== 'active') throw new Error('Timer is not active');
  const now = Date.now();
  const row = {
    ...current,
    stoppedAt: now,
    status: 'stopped' as const,
    revision: current.revision + 1,
  };
  await db.transaction('rw', db.intervals, db.outbox, async () => {
    await db.intervals.put(row);
    await enqueue('interval', row.id, row.sessionId, 'put', row, row.revision);
  });
  return row;
}
export async function stopResuscitationTimer(id: string) {
  const now = Date.now();
  const current = await db.intervals.get(id);
  if (!current || current.type !== 'resuscitation' || current.status !== 'active')
    throw new Error('Resuscitation timer is not active');
  const interval = {
    ...current,
    stoppedAt: now,
    status: 'stopped' as const,
    revision: current.revision + 1,
  };
  const event: EventRecord = {
    id: crypto.randomUUID(),
    sessionId: current.sessionId,
    kind: 'resuscitation-stop',
    label: 'Resuscitation timer end',
    details: {
      durationSeconds: Number(((now - current.startedAt) / 1000).toFixed(1)),
    },
    occurredAt: now,
    revision: 1,
  };
  await db.transaction('rw', db.intervals, db.events, db.outbox, async () => {
    await db.intervals.put(interval);
    await db.events.add(event);
    await enqueue('interval', interval.id, interval.sessionId, 'put', interval, interval.revision);
    await enqueue('event', event.id, event.sessionId, 'put', event, 1);
  });
  return interval;
}
export async function correctEvent(
  id: string,
  patch: Partial<Pick<EventRecord, 'occurredAt' | 'label' | 'details'>>,
) {
  const current = await db.events.get(id);
  if (!current) throw new Error('Record not found');
  const row = { ...current, ...patch, revision: current.revision + 1 };
  await db.transaction('rw', db.events, db.outbox, async () => {
    await db.events.put(row);
    await enqueue('event', row.id, row.sessionId, 'put', row, row.revision);
  });
  return row;
}
export async function deleteEvent(id: string) {
  const current = await db.events.get(id);
  if (!current) return;
  await db.transaction('rw', db.events, db.outbox, async () => {
    await db.events.delete(id);
    await enqueue('event', id, current.sessionId, 'delete', undefined, current.revision + 1);
  });
}
export async function startTimedEvent(
  sessionId: string,
  type: TimerInterval['type'],
  kind: EventRecord['kind'],
  label: string,
  details: Record<string, unknown> = {},
  eventLabel = label,
) {
  const now = Date.now();
  const interval: TimerInterval = {
    id: crypto.randomUUID(),
    sessionId,
    type,
    label,
    startedAt: now,
    status: 'active',
    revision: 1,
  };
  const event: EventRecord = {
    id: crypto.randomUUID(),
    sessionId,
    kind,
    label: eventLabel,
    details,
    occurredAt: now,
    revision: 1,
  };
  await db.transaction('rw', db.intervals, db.events, db.outbox, async () => {
    await db.intervals.add(interval);
    await db.events.add(event);
    await enqueue('interval', interval.id, sessionId, 'put', interval, 1);
    await enqueue('event', event.id, sessionId, 'put', event, 1);
  });
  return interval;
}
export async function stopTimedEvent(id: string, kind: EventRecord['kind'], label: string) {
  const now = Date.now();
  const current = await db.intervals.get(id);
  if (!current || current.status !== 'active') throw new Error('Timer is not active');
  const interval = {
    ...current,
    stoppedAt: now,
    status: 'stopped' as const,
    revision: current.revision + 1,
  };
  const event: EventRecord = {
    id: crypto.randomUUID(),
    sessionId: current.sessionId,
    kind,
    label,
    details: {
      durationSeconds: Number(((now - current.startedAt) / 1000).toFixed(1)),
    },
    occurredAt: now,
    revision: 1,
  };
  await db.transaction('rw', db.intervals, db.events, db.outbox, async () => {
    await db.intervals.put(interval);
    await db.events.add(event);
    await enqueue('interval', interval.id, interval.sessionId, 'put', interval, interval.revision);
    await enqueue('event', event.id, event.sessionId, 'put', event, 1);
  });
  return interval;
}
export async function recordEblIncrement(sessionId: string, addedMl: number) {
  const now = Date.now();
  const id = crypto.randomUUID();
  await db.transaction('rw', db.events, db.outbox, async () => {
    const previous = await db.events
      .where('sessionId')
      .equals(sessionId)
      .and((x) => x.kind === 'ebl-increment')
      .toArray();
    const runningTotalMl =
      previous.reduce((sum, x) => sum + Number(x.details.addedMl || 0), 0) + addedMl;
    const event: EventRecord = {
      id,
      sessionId,
      kind: 'ebl-increment',
      label: `EBL +${addedMl} mL`,
      details: { addedMl, runningTotalMl, preset: `${addedMl}mL` },
      occurredAt: now,
      revision: 1,
    };
    await db.events.add(event);
    await enqueue('event', event.id, sessionId, 'put', event, 1);
  });
  return id;
}
async function enqueue(
  entityType: 'session' | 'event' | 'interval',
  entityId: string,
  sessionId: string,
  action: 'put' | 'delete',
  payload: unknown,
  revision: number,
) {
  await db.outbox.add({
    operationId: crypto.randomUUID(),
    entityType,
    entityId,
    sessionId,
    action,
    revision,
    occurredAt: Date.now(),
    ...(action === 'put' ? { payload } : {}),
    state: 'pending',
    attempts: 0,
  });
}
