data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_vpc" "main" {
  cidr_block           = "10.20.0.0/16"
  enable_dns_hostnames = true
  tags                 = { Name = var.project }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = var.project }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.20.1.0/24"
  availability_zone       = data.aws_availability_zones.available.names[0]
  map_public_ip_on_launch = true
  tags                    = { Name = "${var.project}-public" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
  tags = { Name = "${var.project}-public" }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_security_group" "servers" {
  name        = "${var.project}-servers"
  description = "Task manager servers"
  vpc_id      = aws_vpc.main.id
  tags        = { Name = "${var.project}-servers" }
}

locals {
  open_ports = {
    "SSH"                       = 22
    "Grafana"                   = 3000
    "Jenkins or app on Compose" = 8080
    "SonarQube"                 = 9000
    "Prometheus"                = 9090
    "Alertmanager"              = 9093
    "App on Kubernetes"         = 30080
  }
}

resource "aws_vpc_security_group_ingress_rule" "from_me" {
  for_each          = local.open_ports
  security_group_id = aws_security_group.servers.id
  description       = each.key
  cidr_ipv4         = "${var.my_ip}/32"
  ip_protocol       = "tcp"
  from_port         = each.value
  to_port           = each.value
}

resource "aws_vpc_security_group_ingress_rule" "between_servers" {
  security_group_id            = aws_security_group.servers.id
  description                  = "Servers can reach each other"
  referenced_security_group_id = aws_security_group.servers.id
  ip_protocol                  = "-1"
}

resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.servers.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}
