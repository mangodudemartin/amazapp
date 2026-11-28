import Dexie, { type Table } from 'dexie';
import type { BirthSession, EventRecord, TimerInterval, SyncOperation } from '@amazapp/contracts';
export type SyncState = 'pending' | 'sending' | 'acked' | 'blocked';
export interface PendingOperation extends SyncOperation {
  state: SyncState;
  attempts: number;
  lastError?: string;
}
export interface ExportJob {
  id: string;
  sessionId: string;
  format: 'text' | 'pdf';
  state: 'pending' | 'processing' | 'completed' | 'failed';
  requestedAt: number;
  lastError?: string;
}
export class BirthDatabase extends Dexie {
  sessions!: Table<BirthSession, string>;
  events!: Table<EventRecord, string>;
  intervals!: Table<TimerInterval, string>;
  outbox!: Table<PendingOperation, string>;
  exportJobs!: Table<ExportJob, string>;

  constructor() {
    super('birth-documentation');
    this.version(1).stores({
      sessions: 'id,status,createdAt,updatedAt',
      events: 'id,sessionId,kind,occurredAt,revision,[sessionId+occurredAt]',
      intervals: 'id,sessionId,type,status,revision,[sessionId+status]',
      outbox: 'operationId,state,sessionId,occurredAt',
      exportJobs: 'id,sessionId,state,requestedAt',
    });
  }
}
export const db = new BirthDatabase();
export const installation = async () => {
  let value = localStorage.getItem('installation-id');
  if (!value) {
    value = crypto.randomUUID();
    localStorage.setItem('installation-id', value);
  }
  return value;
};
