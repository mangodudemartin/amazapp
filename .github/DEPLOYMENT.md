# Azure deployment bootstrap

## Required one-time setup

1. Create Azure and GitHub environments named `development` and `production`.
2. Add GitHub environment variables (or same-named environment secrets for compatibility):
   - `AZURE_CLIENT_ID`
   - `AZURE_TENANT_ID=fb8e94a0-b9af-4c42-8566-e917bdefccf0`
   - `AZURE_SUBSCRIPTION_ID=6d48a159-84f5-4014-a5d5-f9e68ccd8eed`
   - `AZURE_RESOURCE_GROUP=amazdev` or `amaz`
3. Configure an Entra app/service principal for GitHub OIDC with federated credentials for branch `development` and `main`. Grant only required roles for the target resource groups plus permission to create application registrations/service principals.
4. Add environment secrets: `SQL_ADMIN_LOGIN`, `SQL_ADMIN_PASSWORD`, and `ALLOWED_EMAILS`. The Static Web Apps deployment token is read as a masked sensitive Terraform output during the deployment.
5. Create a Terraform remote-state storage account and copy `infra/terraform/backend.hcl.example` to the untracked local/pipeline-provided `infra/terraform/backend.hcl` with values. This file is intentionally not committed.
6. Manually create/configure the Microsoft Entra External ID external tenant and Google social identity provider. The Terraform app registrations are source-managed; the provider secret remains a one-time administrative bootstrap.
7. Protect `production` with required reviewers in GitHub.

## Branch behavior

- `development` deploys dev infrastructure to resource group `amazdev`.
- `main` deploys paid/SLA production infrastructure to resource group `amaz` and requires the production GitHub environment policy.
- Pull requests run build/test/terraform validation and a dev terraform plan when identities are configured.

## Security limitation

Static Web Apps managed Functions cannot use managed identity/Key Vault references. The initial pipeline therefore writes a narrow SQL login connection string to encrypted SWA application settings. Rotate this credential and migrate to bring-your-own Functions with managed identity if production requirements justify that complexity.

```raw

```
