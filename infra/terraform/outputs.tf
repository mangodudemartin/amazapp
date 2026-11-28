output "static_web_app_name" {
  value = azurerm_static_web_app.pwa.name
}

output "static_web_app_hostname" {
  value = azurerm_static_web_app.pwa.default_host_name
}

output "static_web_app_api_key" {
  value     = azurerm_static_web_app.pwa.api_key
  sensitive = true
}

output "sql_server_fqdn" {
  value = azurerm_mssql_server.sql.fully_qualified_domain_name
}

output "sql_database" {
  value = azurerm_mssql_database.app.name
}

output "pwa_client_id" {
  value = azuread_application.pwa.client_id
}

output "api_client_id" {
  value = azuread_application.api.client_id
}

output "application_insights_connection_string" {
  value     = azurerm_application_insights.api.connection_string
  sensitive = true
}

output "google_federation_pending" {
  value = var.google_federation_pending
}
