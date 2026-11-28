CREATE OR ALTER PROCEDURE dbo.apply_sync_operation
 @installationId uniqueidentifier,
 @entityId uniqueidentifier,
 @sessionId uniqueidentifier,
 @entityType nvarchar(24),
 @action nvarchar(8),
 @revision int,
 @payload nvarchar(max) = NULL,
 @occurredAt bigint
AS BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 IF @entityType='event' AND @action='put'
 BEGIN
   MERGE dbo.birth_events WITH(HOLDLOCK) AS target USING (SELECT @entityId id) source ON target.id=source.id
   WHEN MATCHED AND @revision>target.revision THEN UPDATE SET payload=@payload,revision=@revision,occurred_at=@occurredAt,updated_at=sysutcdatetime()
   WHEN NOT MATCHED THEN INSERT(id,session_id,installation_id,payload,revision,occurred_at) VALUES(@entityId,@sessionId,@installationId,@payload,@revision,@occurredAt);
 END
 ELSE IF @entityType='interval' AND @action='put'
 BEGIN
   MERGE dbo.timer_intervals WITH(HOLDLOCK) AS target USING (SELECT @entityId id) source ON target.id=source.id
   WHEN MATCHED AND @revision>target.revision THEN UPDATE SET payload=@payload,revision=@revision,occurred_at=@occurredAt,updated_at=sysutcdatetime()
   WHEN NOT MATCHED THEN INSERT(id,session_id,installation_id,payload,revision,occurred_at) VALUES(@entityId,@sessionId,@installationId,@payload,@revision,@occurredAt);
 END
 ELSE IF @entityType='session' AND @action='put'
 BEGIN
   MERGE dbo.birth_sessions WITH(HOLDLOCK) AS target USING (SELECT @entityId id) source ON target.id=source.id
   WHEN MATCHED AND @revision>target.revision THEN UPDATE SET payload=@payload,revision=@revision,occurred_at=@occurredAt,updated_at=sysutcdatetime()
   WHEN NOT MATCHED THEN INSERT(id,installation_id,payload,revision,occurred_at) VALUES(@entityId,@installationId,@payload,@revision,@occurredAt);
 END
 ELSE IF @entityType='event' AND @action='delete' DELETE dbo.birth_events WHERE id=@entityId AND installation_id=@installationId;
 ELSE IF @entityType='interval' AND @action='delete' DELETE dbo.timer_intervals WHERE id=@entityId AND installation_id=@installationId;
 ELSE IF @entityType='session' AND @action='delete' BEGIN DELETE dbo.timer_intervals WHERE session_id=@entityId AND installation_id=@installationId; DELETE dbo.birth_events WHERE session_id=@entityId AND installation_id=@installationId; DELETE dbo.birth_sessions WHERE id=@entityId AND installation_id=@installationId; END
 ELSE THROW 50001,'Unsupported sync operation',1;
END;
