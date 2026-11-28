import { describe, expect, it } from 'vitest';
import { syncBatchSchema } from './index.js';

describe('sync contract', () => {
  it('rejects an empty batch', () =>
    expect(
      syncBatchSchema.safeParse({ installationId: crypto.randomUUID(), operations: [] }).success,
    ).toBe(false));
});
