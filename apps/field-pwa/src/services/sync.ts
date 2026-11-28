import { syncBatchSchema } from '@amazapp/contracts';
import { db, type PendingOperation } from '../db';
import { accessToken } from './auth';
export async function syncPending() {
  const token = await accessToken();
  if (!token) return 'auth-required';
  const operations = await db.outbox
    .where('state')
    .anyOf('pending', 'sending')
    .limit(100)
    .toArray();
  if (!operations.length) return 'idle';
  const ids = operations.map((x) => x.operationId);
  await db.outbox
    .where('operationId')
    .anyOf(ids)
    .modify({ state: 'sending' as const });
  try {
    const body = {
      installationId:
        operations[0]!.payload && typeof operations[0]!.payload === 'object'
          ? (operations[0]!.payload as any).installationId
          : localStorage.getItem('installation-id'),
      operations,
    };
    const parsed = syncBatchSchema.safeParse(body);
    if (!parsed.success) {
      await markBlocked(ids, 'Invalid local sync payload');
      return 'blocked';
    }
    const response = await fetch('/api/v1/sync/operations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(parsed.data),
    });
    if (!response.ok) throw new Error(`Sync failed (${response.status})`);
    const results = (await response.json()) as {
      results: { operationId: string; state: string }[];
    };
    await db.transaction('rw', db.outbox, async () => {
      for (const result of results.results) {
        const row = await db.outbox.get(result.operationId);
        if (!row) continue;
        if (result.state === 'accepted' || result.state === 'duplicate')
          await db.outbox.delete(row.operationId);
        else await db.outbox.update(row.operationId, { state: 'blocked', lastError: result.state });
      }
    });
    return 'complete';
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sync failed';
    await db.outbox
      .where('operationId')
      .anyOf(ids)
      .modify((row: PendingOperation) => {
        row.state = 'pending';
        row.attempts += 1;
        row.lastError = message;
      });
    return 'retry';
  }
}
async function markBlocked(ids: string[], message: string) {
  await db.outbox
    .where('operationId')
    .anyOf(ids)
    .modify({ state: 'blocked' as const, lastError: message });
}
