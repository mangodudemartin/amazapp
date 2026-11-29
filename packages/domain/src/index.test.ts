import { describe, expect, it } from 'vitest';
import {
  eblRunningTotals,
  elapsedMs,
  fhtBaseline,
  fhtBpm,
  fhtCycleElapsedMs,
  formatElapsed,
  milestoneReached,
} from './index.js';
describe('domain arithmetic', () => {
  it('calculates elapsed from timestamps', () =>
    expect(elapsedMs(1000, undefined, 4000)).toBe(3000));
  it('formats elapsed values', () => expect(formatElapsed(65000)).toBe('01:05'));
  it('calculates baseline', () => expect(fhtBaseline([10, 12, 14])).toBe(12));
  it('converts five-second counts to beats per minute', () => expect(fhtBpm(12)).toBe(144));
  it('resets elapsed time on exact five-second boundaries', () => {
    expect(fhtCycleElapsedMs(1000, 5999)).toBe(4999);
    expect(fhtCycleElapsedMs(1000, 6000)).toBe(0);
    expect(fhtCycleElapsedMs(1000, 6250)).toBe(250);
  });
  it('recomputes EBL totals', () =>
    expect(eblRunningTotals([{ addedMl: 25 }, { addedMl: 100 }])).toEqual([25, 125]));
  it('detects thirty-second boundaries', () => expect(milestoneReached(29999, 30000)).toBe(true));
});
