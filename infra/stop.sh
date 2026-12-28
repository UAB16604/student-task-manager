#!/usr/bin/env bash
# Stops all servers so they no longer cost money per hour. Disks and data stay.
set -euo pipefail
cd "$(dirname "$0")/terraform"
ids="$(terraform output -json instance_ids | tr -d '[]"\r' | tr ',' ' ')"
# shellcheck disable=SC2086
aws ec2 stop-instances --instance-ids $ids --query 'StoppingInstances[].[InstanceId,CurrentState.Name]' --output text
