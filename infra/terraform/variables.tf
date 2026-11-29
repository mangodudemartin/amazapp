variable "subscription_id" {
  type = string
}

variable "tenant_id" {
  type = string
}

variable "environment" {
  type = string
  validation {
    condition     = contains(["dev", "prod"], var.environment)
    error_message = "environment must be dev or prod"
  }
}

variable "region" {
  type    = string
  default = "westus3"
}

variable "static_web_app_region" {
  type    = string
  default = "westus2"
}

variable "resource_group_name" {
  type = string
}

variable "name_prefix" {
  type    = string
  default = "amazapp"
}

variable "sql_admin_login" {
  type = string
}

variable "sql_admin_password" {
  type      = string
  sensitive = true
}

variable "allowed_emails" {
  type    = list(string)
  default = []
}

variable "external_id_tenant_name" {
  type = string
}

variable "google_federation_pending" {
  type        = bool
  default     = true
  description = "Manual bootstrap marker for External ID Google provider"
}

variable "production_sla" {
  type    = bool
  default = false
}
