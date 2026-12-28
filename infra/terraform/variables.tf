variable "region" {
  type    = string
  default = "us-east-1"
}

variable "project" {
  type    = string
  default = "task-manager"
}

variable "my_ip" {
  description = "Your public IP address. Only this address can reach the servers."
  type        = string
  validation {
    condition     = can(cidrhost("${var.my_ip}/32", 0))
    error_message = "my_ip must be a plain IPv4 address, for example 203.0.113.7."
  }
}

variable "public_key_file" {
  description = "Public SSH key that is put on the servers."
  type        = string
}

variable "servers" {
  description = "Server sizes. All three types are free tier eligible."
  type        = map(object({ type = string, disk_gb = number }))
  default = {
    app        = { type = "c7i-flex.large", disk_gb = 30 }
    ci         = { type = "m7i-flex.large", disk_gb = 40 }
    monitoring = { type = "t3.small", disk_gb = 16 }
  }
}
