import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
export function useActiveSession() {
  return useLiveQuery(() => db.sessions.orderBy('createdAt').reverse().first());
}
