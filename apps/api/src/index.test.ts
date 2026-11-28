import { describe, expect, it } from 'vitest';
import { syncBatchSchema } from '@amazapp/contracts';
describe('api boundary', () => {
  it('rejects malformed request', () => expect(syncBatchSchema.safeParse({}).success).toBe(false));
});
