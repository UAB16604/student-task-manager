data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

resource "aws_key_pair" "main" {
  key_name   = var.project
  public_key = file(var.public_key_file)
}

resource "aws_instance" "server" {
  for_each               = var.servers
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = each.value.type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.servers.id]
  key_name               = aws_key_pair.main.key_name
  iam_instance_profile   = each.key == "ci" ? aws_iam_instance_profile.ci.name : null

  root_block_device {
    volume_size = each.value.disk_gb
    volume_type = "gp3"
    encrypted   = true
  }

  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 2 # Jenkins runs in a container and needs one hop more
  }

  # A newer Ubuntu image must not rebuild running servers.
  lifecycle {
    ignore_changes = [ami]
  }

  tags = { Name = "${var.project}-${each.key}" }
}

resource "local_file" "inventory" {
  filename        = "${path.module}/../ansible/inventory.ini"
  file_permission = "0644"
  content = join("\n", concat(
    [for name, server in aws_instance.server : "${name} ansible_host=${server.private_ip}"],
    [
      "",
      "[all:vars]",
      "ansible_user=ubuntu",
      "aws_region=${var.region}",
      "registry=${split("/", aws_ecr_repository.images["task-backend"].repository_url)[0]}",
      "",
    ]
  ))
}
