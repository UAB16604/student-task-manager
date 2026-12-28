#!/usr/bin/env bash
# Run by Jenkins. Puts one image version on the Kubernetes server and waits until it is live.
# Needs: REGISTRY, TAG, AWS_REGION, APP_HOST, SSH_KEY
set -euo pipefail

on_app() {
  ssh -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$HOME/.ssh_known_hosts" "ubuntu@$APP_HOST" "$@"
}

on_app 'kubectl apply -f -' < k8s/00-namespace.yaml

# The database password is made once, inside the cluster.
on_app 'kubectl -n tasks get secret mongo-secret >/dev/null 2>&1 ||
  kubectl -n tasks create secret generic mongo-secret --from-literal=password="$(openssl rand -hex 24)"'

# ECR logins expire after 12 hours, so every deploy renews the pull secret.
aws ecr get-login-password --region "$AWS_REGION" | on_app "read -r pw
  kubectl -n tasks create secret docker-registry ecr-creds --docker-server='$REGISTRY' \
    --docker-username=AWS --docker-password=\"\$pw\" --dry-run=client -o yaml | kubectl apply -f -"

for file in k8s/[1-9]*.yaml; do
  cat "$file"
  echo '---'
done | sed "s#REGISTRY/#$REGISTRY/#; s#:TAG\$#:$TAG#" | on_app 'kubectl apply -f -'

for name in mongo backend frontend; do
  on_app "kubectl -n tasks rollout status deployment/$name --timeout=240s"
done
on_app 'curl -fsS --retry 10 --retry-delay 2 --retry-all-errors http://127.0.0.1:30080/api/health'
echo
