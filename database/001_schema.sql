IF OBJECT_ID('dbo.sync_operations','U') IS NULL
CREATE TABLE dbo.sync_operations (
 installation_id uniqueidentifier NOT NULL,
 operation_id uniqueidentifier NOT NULL,
 entity_id uniqueidentifier NOT NULL,
 session_id uniqueidentifier NOT NULL,
 entity_type nvarchar(24) NOT NULL CHECK(entity_type IN ('session','event','interval')),
 action nvarchar(8) NOT NULL CHECK(action IN ('put','delete')),
 revision int NOT NULL CHECK(revision > 0),
 occurred_at bigint NOT NULL,
 payload nvarchar(max) NULL,
 received_at datetime2 NOT NULL DEFAULT sysutcdatetime(),
 CONSTRAINT PK_sync_operations PRIMARY KEY(installation_id,operation_id)
);
IF OBJECT_ID('dbo.accounts','U') IS NULL
CREATE TABLE dbo.accounts (
 external_subject nvarchar(255) NOT NULL CONSTRAINT PK_accounts PRIMARY KEY,
 email nvarchar(320) NOT NULL,
 is_allowed bit NOT NULL DEFAULT 0,
 created_at datetime2 NOT NULL DEFAULT sysutcdatetime(),
 updated_at datetime2 NOT NULL DEFAULT sysutcdatetime()
);
IF OBJECT_ID('dbo.installations','U') IS NULL
CREATE TABLE dbo.installations (
 id uniqueidentifier NOT NULL CONSTRAINT PK_installations PRIMARY KEY,
 external_subject nvarchar(255) NOT NULL REFERENCES dbo.accounts(external_subject),
 created_at datetime2 NOT NULL DEFAULT sysutcdatetime()
);
IF OBJECT_ID('dbo.birth_sessions','U') IS NULL
CREATE TABLE dbo.birth_sessions (
 id uniqueidentifier NOT NULL CONSTRAINT PK_birth_sessions PRIMARY KEY,
 installation_id uniqueidentifier NOT NULL REFERENCES dbo.installations(id),
 payload nvarchar(max) NOT NULL,
 revision int NOT NULL,
 occurred_at bigint NOT NULL,
 updated_at datetime2 NOT NULL DEFAULT sysutcdatetime()
);
IF OBJECT_ID('dbo.birth_events','U') IS NULL
CREATE TABLE dbo.birth_events (
 id uniqueidentifier NOT NULL CONSTRAINT PK_birth_events PRIMARY KEY,
 session_id uniqueidentifier NOT NULL REFERENCES dbo.birth_sessions(id),
 installation_id uniqueidentifier NOT NULL REFERENCES dbo.installations(id),
 payload nvarchar(max) NOT NULL,
 revision int NOT NULL,
 occurred_at bigint NOT NULL,
 updated_at datetime2 NOT NULL DEFAULT sysutcdatetime(),
 INDEX IX_birth_events_session_time(session_id,occurred_at)
);
IF OBJECT_ID('dbo.timer_intervals','U') IS NULL
CREATE TABLE dbo.timer_intervals (
 id uniqueidentifier NOT NULL CONSTRAINT PK_timer_intervals PRIMARY KEY,
 session_id uniqueidentifier NOT NULL REFERENCES dbo.birth_sessions(id),
 installation_id uniqueidentifier NOT NULL REFERENCES dbo.installations(id),
 payload nvarchar(max) NOT NULL,
 revision int NOT NULL,
 occurred_at bigint NOT NULL,
 updated_at datetime2 NOT NULL DEFAULT sysutcdatetime(),
 INDEX IX_timer_intervals_session(session_id)
);
