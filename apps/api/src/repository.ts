import sql from 'mssql';
import type { SyncOperation } from '@amazapp/contracts';
import { database } from './sql.js';
export async function syncOperations(
  subject: string,
  email: string,
  installationId: string,
  operations: SyncOperation[],
) {
  const transaction = new sql.Transaction(await database());
  await transaction.begin();
  try {
    await new sql.Request(transaction)
      .input('subject', sql.NVarChar(255), subject)
      .input('email', sql.NVarChar(320), email)
      .input('installationId', sql.UniqueIdentifier, installationId)
      .query(
        `MERGE dbo.accounts WITH (HOLDLOCK) AS t
      USING (SELECT @subject subject, @email email) s
        ON t.external_subject = s.subject
      WHEN MATCHED THEN
        UPDATE SET email = s.email, is_allowed = 1, updated_at = sysutcdatetime()
      WHEN NOT MATCHED THEN
        INSERT(external_subject, email, is_allowed) VALUES(@subject, @email, 1); INSERT INTO dbo.installations(id,external_subject) SELECT @installationId,@subject WHERE NOT EXISTS(SELECT 1 FROM dbo.installations WHERE id=@installationId AND external_subject=@subject);`,
      );
    const allowed = await new sql.Request(transaction)
      .input('subject', sql.NVarChar(255), subject)
      .query<{ is_allowed: boolean }>(
        'SELECT is_allowed FROM dbo.accounts WHERE external_subject=@subject',
      );
    if (!allowed.recordset[0]?.is_allowed)
      throw Object.assign(new Error('Account is not allowlisted'), { status: 403 });
    const results = [];
    for (const op of operations) {
      const existing = await new sql.Request(transaction)
        .input('installationId', sql.UniqueIdentifier, installationId)
        .input('operationId', sql.UniqueIdentifier, op.operationId)
        .query(
          'SELECT operation_id FROM dbo.sync_operations WHERE installation_id=@installationId AND operation_id=@operationId',
        );
      if (existing.recordset.length) {
        results.push({
          operationId: op.operationId,
          state: 'duplicate',
          serverRevision: op.revision,
        });
        continue;
      }
      const req = new sql.Request(transaction)
        .input('installationId', sql.UniqueIdentifier, installationId)
        .input('operationId', sql.UniqueIdentifier, op.operationId)
        .input('entityId', sql.UniqueIdentifier, op.entityId)
        .input('sessionId', sql.UniqueIdentifier, op.sessionId)
        .input('revision', sql.Int, op.revision)
        .input('entityType', sql.NVarChar(24), op.entityType)
        .input('action', sql.NVarChar(8), op.action)
        .input('payload', sql.NVarChar(sql.MAX), op.payload ? JSON.stringify(op.payload) : null)
        .input('occurredAt', sql.BigInt, op.occurredAt);
      await req.query(
        `INSERT dbo.sync_operations(installation_id,operation_id,entity_id,session_id,entity_type,action,revision,occurred_at,payload) VALUES(@installationId,@operationId,@entityId,@sessionId,@entityType,@action,@revision,@occurredAt,@payload); EXEC dbo.apply_sync_operation @installationId,@entityId,@sessionId,@entityType,@action,@revision,@payload,@occurredAt;`,
      );
      results.push({ operationId: op.operationId, state: 'accepted', serverRevision: op.revision });
    }
    await transaction.commit();
    return results;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
