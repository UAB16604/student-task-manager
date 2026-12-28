#!/usr/bin/env bash
# Starts the servers again and shows the new links. Public addresses change on every start.
set -euo pipefail
cd "$(dirname "$0")/terraform"
: "${SSH_KEY:?Set SSH_KEY to the path of your private key}"
ids="$(terraform output -json instance_ids | tr -d '[]"\r' | tr ',' ' ')"
# shellcheck disable=SC2086
aws ec2 start-instances --instance-ids $ids --query 'StartingInstances[].[InstanceId,CurrentState.Name]' --output text
# shellcheck disable=SC2086
aws ec2 wait instance-running --instance-ids $ids
export TF_VAR_public_key_file="$SSH_KEY.pub"
TF_VAR_my_ip="$(curl -fsS https://checkip.amazonaws.com)"
export TF_VAR_my_ip
terraform apply -input=false -auto-approve | grep -E '^Apply|Error'
terraform output links
