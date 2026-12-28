#!/usr/bin/env bash
# Deletes everything this project created on AWS. Terraform asks before it starts.
set -euo pipefail
cd "$(dirname "$0")/terraform"
export TF_VAR_public_key_file="${SSH_KEY:?Set SSH_KEY to the path of your private key}.pub" TF_VAR_my_ip=127.0.0.1
terraform destroy
