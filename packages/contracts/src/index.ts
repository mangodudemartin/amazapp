import { z } from 'zod';

export const idSchema = z.string().uuid();
export const timestampSchema = z.number().int().nonnegative();
export const revisionSchema = z.number().int().positive();
export const eventKindSchema = z.enum([
  'birth-event',
  'shoulder-start',
  'shoulder-stop',
  'maneuver-start',
  'maneuver-stop',
  'maneuver-once',
  'resuscitation-start',
  'resuscitation-stop',
  'resuscitation-action',
  'pph-onset',
  'placenta-status',
  'uterine-assessment',
  'ebl-increment',
  'medication',
  'fht-start',
  'fht-stop',
  'fht-count',
  'fht-skip',
  'contraction-start',
  'contraction-stop',
  'emergency-call',
]);
export const eventSchema = z.object({
  id: idSchema,
  sessionId: idSchema,
  kind: eventKindSchema,
  occurredAt: timestampSchema,
  revision: revisionSchema,
  label: z.string().min(1).max(120),
  details: z.record(z.string(), z.unknown()).default({}),
});
export const intervalSchema = z.object({
  id: idSchema,
  sessionId: idSchema,
  type: z.enum(['shoulder', 'resuscitation', 'maneuver', 'fht', 'contraction']),
  label: z.string().max(120).optional(),
  startedAt: timestampSchema,
  stoppedAt: timestampSchema.optional(),
  status: z.enum(['active', 'stopped']),
  revision: revisionSchema,
});
export const sessionSchema = z.object({
  id: idSchema,
  installationId: idSchema,
  label: z.string().max(80).optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  status: z.enum(['active', 'closed']),
  revision: revisionSchema,
});
export const syncOperationSchema = z.object({
  operationId: idSchema,
  entityType: z.enum(['session', 'event', 'interval']),
  entityId: idSchema,
  sessionId: idSchema,
  action: z.enum(['put', 'delete']),
  revision: revisionSchema,
  occurredAt: timestampSchema,
  payload: z.unknown().optional(),
});
export const syncBatchSchema = z.object({
  installationId: idSchema,
  operations: z.array(syncOperationSchema).min(1).max(100),
});
export const syncResultSchema = z.object({
  operationId: idSchema,
  state: z.enum(['accepted', 'duplicate', 'rejected']),
  code: z
    .enum(['unauthorized', 'stale_revision', 'invalid_payload', 'quota', 'server_error'])
    .optional(),
  serverRevision: revisionSchema.optional(),
});
export type EventRecord = z.infer<typeof eventSchema>;
export type TimerInterval = z.infer<typeof intervalSchema>;
export type BirthSession = z.infer<typeof sessionSchema>;
export type SyncOperation = z.infer<typeof syncOperationSchema>;
export type SyncResult = z.infer<typeof syncResultSchema>;
