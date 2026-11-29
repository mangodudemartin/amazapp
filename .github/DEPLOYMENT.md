# Azure deployment bootstrap

## Required one-time setup

1. Create GitHub environments named `development` and `production`.
2. Add these non-secret environment variables when you need to override the checked-in defaults:
   - `AZURE_CLIENT_ID=8c618e06-4557-4131-b073-e9b69596cbd2`
   - `AZURE_TENANT_ID=fb8e94a0-b9af-4c42-8566-e917bdefccf0`
   - `AZURE_SUBSCRIPTION_ID=6d48a159-84f5-4014-a5d5-f9e68ccd8eed`
   - `AZURE_RESOURCE_GROUP=amazdev` for development or `amaz` for production
3. The `amazapp-github-actions` Entra application uses environment-scoped federated credentials:
   - `repo:mangodudemartin/amazapp:environment:development`
   - `repo:mangodudemartin/amazapp:environment:production`
     It has Contributor access on `amazdev` and `amaz`, Storage Blob Data Contributor on the state account, and Microsoft Graph `Application.ReadWrite.All` for Terraform-managed app registrations.
4. Add environment secrets: `SQL_ADMIN_LOGIN`, `SQL_ADMIN_PASSWORD`, and `ALLOWED_EMAILS`. The Static Web Apps deployment token is read as a masked sensitive Terraform output during deployment.
5. Terraform remote state is stored in `amazapptfstate7116f2` and configured through the committed `infra/terraform/backend.hcl`. The backend uses Azure AD auth; do not add a storage key or SAS token.
6. Manually create/configure the Microsoft Entra External ID external tenant and Google social identity provider. Terraform manages the application registrations, but the Google provider secret remains a one-time administrative bootstrap.
7. Protect `production` with required reviewers in GitHub.

## Branch behavior

- `development` deploys dev infrastructure to resource group `amazdev`.
- `main` deploys paid/SLA production infrastructure to resource group `amaz` and requires the production GitHub environment policy.
- Pull requests run build/test/validation. The Azure Terraform plan runs only for branches in this repository because fork workflows cannot receive OIDC tokens or environment secrets.

## Security limitation

Static Web Apps managed Functions cannot use managed identity/Key Vault references. The initial pipeline therefore writes a narrow SQL login connection string to encrypted SWA application settings. Rotate this credential and migrate to bring-your-own Functions with managed identity if production requirements justify that complexity.

<!-- Deployment bootstrap notes end. -->
