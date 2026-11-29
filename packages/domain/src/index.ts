import type { EventRecord, TimerInterval } from '@amazapp/contracts';

export const elapsedMs = (startedAt: number, stoppedAt: number | undefined, now = Date.now()) =>
  Math.max(0, (stoppedAt ?? now) - startedAt);
export const formatElapsed = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};
export const fhtBaseline = (counts: number[]) =>
  counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : null;
export const fhtBpm = (fiveSecondCount: number) => fiveSecondCount * 12;
export const fhtCycleElapsedMs = (startedAt: number, now = Date.now(), cycleMs = 5_000) =>
  Math.max(0, now - startedAt) % cycleMs;
export const contractionDuration = (start: number, stop: number) => Math.max(0, stop - start);
export const latestStartInterval = (starts: number[]) =>
  starts.length < 2 ? null : starts.at(-1)! - starts.at(-2)!;
export const eblRunningTotals = (items: { addedMl: number }[]) => {
  let total = 0;
  return items.map((x) => (total += x.addedMl));
};
export const activeIntervals = (items: TimerInterval[]) =>
  items.filter((x) => x.status === 'active');
export const numericFhtCounts = (items: EventRecord[]) =>
  items
    .filter((x) => x.kind === 'fht-count')
    .map((x) => Number(x.details.count))
    .filter(Number.isFinite);
export const milestoneReached = (previous: number, current: number, interval = 30_000) =>
  Math.floor(current / interval) > Math.floor(previous / interval);
