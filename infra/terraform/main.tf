locals {
  prefix = "${var.name_prefix}-${var.environment}"
  tags = {
    application = "amazapp"
    environment = var.environment
    managed_by  = "terraform"
  }
}

resource "azurerm_resource_group" "app" {
  name     = var.resource_group_name
  location = var.region
  tags     = local.tags
}

resource "random_string" "suffix" {
  length  = 6
  upper   = false
  special = false
}

resource "azurerm_static_web_app" "pwa" {
  name                = "${local.prefix}-pwa-${random_string.suffix.result}"
  resource_group_name = azurerm_resource_group.app.name
  location            = var.static_web_app_region
  sku_tier            = var.production_sla ? "Standard" : "Free"
  sku_size            = var.production_sla ? "Standard" : "Free"
  tags                = local.tags
  lifecycle {
    ignore_changes = [repository_branch, repository_url, app_settings]
  }
}

resource "azurerm_application_insights" "api" {
  name                 = "${local.prefix}-insights-${random_string.suffix.result}"
  location             = var.region
  resource_group_name  = azurerm_resource_group.app.name
  application_type     = "web"
  retention_in_days    = 30
  daily_data_cap_in_gb = 1
  tags                 = local.tags
}

resource "azurerm_mssql_server" "sql" {
  name                         = "${local.prefix}-sql-${random_string.suffix.result}"
  resource_group_name          = azurerm_resource_group.app.name
  location                     = var.region
  version                      = "12.0"
  administrator_login          = var.sql_admin_login
  administrator_login_password = var.sql_admin_password
  minimum_tls_version          = "1.2"
  tags                         = local.tags
}

resource "azurerm_mssql_firewall_rule" "azure" {
  name             = "AllowAzureServices"
  server_id        = azurerm_mssql_server.sql.id
  start_ip_address = "0.0.0.0"
  end_ip_address   = "0.0.0.0"
}

resource "azurerm_mssql_database" "app" {
  name                        = "${local.prefix}-db"
  server_id                   = azurerm_mssql_server.sql.id
  collation                   = "SQL_Latin1_General_CP1_CI_AS"
  license_type                = var.production_sla ? "LicenseIncluded" : null
  max_size_gb                 = 32
  sku_name                    = var.production_sla ? "S0" : "GP_S_Gen5_2"
  min_capacity                = var.production_sla ? null : 0.5
  auto_pause_delay_in_minutes = var.production_sla ? -1 : 60
  zone_redundant              = false
  tags                        = local.tags
}

resource "random_uuid" "access_scope" {}

resource "azuread_application" "api" {
  display_name     = "${local.prefix}-api"
  sign_in_audience = "AzureADandPersonalMicrosoftAccount"
  api {
    mapped_claims_enabled          = false
    requested_access_token_version = 2
    oauth2_permission_scope {
      id                         = random_uuid.access_scope.result
      admin_consent_description  = "Synchronize birth documentation records"
      admin_consent_display_name = "Sync birth documentation"
      value                      = "sync.access"
      type                       = "User"
      enabled                    = true
    }
  }
}

resource "azuread_service_principal" "api" {
  client_id = azuread_application.api.client_id
}

resource "azuread_application" "pwa" {
  display_name     = "${local.prefix}-pwa"
  sign_in_audience = "AzureADandPersonalMicrosoftAccount"
  api {
    requested_access_token_version = 2
  }
  required_resource_access {
    resource_app_id = azuread_application.api.client_id
    resource_access {
      id   = random_uuid.access_scope.result
      type = "Scope"
    }
  }
  single_page_application {
    redirect_uris = [
      "https://${azurerm_static_web_app.pwa.default_host_name}/",
      "http://localhost:5173/"
    ]
  }
}

resource "azuread_service_principal" "pwa" {
  client_id = azuread_application.pwa.client_id
}
