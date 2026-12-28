locals {
  ip = { for name, server in aws_instance.server : name => server.public_ip }
}

output "server_ips" {
  value = local.ip
}

output "instance_ids" {
  value = [for server in aws_instance.server : server.id]
}

output "links" {
  value = {
    app_compose    = "http://${local.ip.app}:8080"
    app_kubernetes = "http://${local.ip.app}:30080"
    jenkins        = "http://${local.ip.ci}:8080"
    sonarqube      = "http://${local.ip.ci}:9000"
    grafana        = "http://${local.ip.monitoring}:3000"
    prometheus     = "http://${local.ip.monitoring}:9090"
    alertmanager   = "http://${local.ip.monitoring}:9093"
  }
}
