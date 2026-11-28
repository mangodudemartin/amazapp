# Database migrations

Migration files in `database/*.sql` run in lexical order from the deployment workflow. They are idempotent. The production pipeline runs them only after Terraform succeeds.

No user values, correction history, or prior entity values belong in these scripts. `sync_operations` retains only operation deduplication metadata and current payload needed to satisfy retry semantics.
