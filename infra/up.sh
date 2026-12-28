#!/usr/bin/env bash
# Creates or updates everything: servers with Terraform, then software with Ansible.
# Safe to run again. Only what changed is updated.
# Needs: terraform, "aws login", and an SSH key pair (SSH_KEY=path, with .pub beside it).
set -euo pipefail
cd "$(dirname "$0")"
: "${SSH_KEY:?Set SSH_KEY to the path of your private key}"

export TF_VAR_public_key_file="$SSH_KEY.pub"
TF_VAR_my_ip="$(curl -fsS https://checkip.amazonaws.com)"
export TF_VAR_my_ip
terraform -chdir=terraform init -input=false > /dev/null
terraform -chdir=terraform apply -input=false -auto-approve
ci="$(terraform -chdir=terraform output -json server_ips | tr -d '\r' | sed -E 's/.*"ci":"([^"]+)".*/\1/')"
repo="$(git remote get-url origin)"

on_ci() { ssh -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 "ubuntu@$ci" "$@"; }
until on_ci 'cloud-init status --wait >/dev/null; true'; do sleep 5; done

# Ansible does not run on Windows, so the CI server runs it for all three servers.
on_ci 'command -v ansible-playbook >/dev/null || { sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ansible >/dev/null; }'
on_ci 'umask 077; cat > ~/.ssh/task-manager' < "$SSH_KEY"
tar -C .. --exclude=node_modules --exclude=.terraform --exclude='*.tfstate*' --exclude='*.tfplan' -czf - app ci docker-compose.yml infra monitoring |
  on_ci 'rm -rf ~/setup && mkdir ~/setup && tar -xzf - -C ~/setup'
on_ci "cd ~/setup/infra/ansible && ansible-playbook site.yml -e repo_url=$repo"
terraform -chdir=terraform output links
