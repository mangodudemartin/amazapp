# Azure Terraform

Terraform provisions the resource group, Static Web App, Application Insights, Azure SQL, and Entra app registrations. The deployment pipeline authenticates to Azure with GitHub OIDC. It never uses an Azure client secret.

`external_id_tenant_name` documents the intended External ID tenant, but External ID tenant creation and Google social-provider credentials require an approved administrative bootstrap. App registrations can be created only by an identity with the required Microsoft Graph application permissions.

Development uses Static Web Apps Free and Azure SQL serverless. Production uses Static Web Apps Standard and Azure SQL S0 by default. Check regional availability and current Azure SQL SKU support before applying.
