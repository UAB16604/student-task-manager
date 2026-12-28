#!/usr/bin/env bash
# Starts the three tiers from the built images, runs the Playwright tests against them, then cleans up.
set -euo pipefail

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-ui-tests}" WEB_PORT="${WEB_PORT:-8090}"
MONGO_PASSWORD="$(openssl rand -hex 16)"
export MONGO_PASSWORD
trap 'docker compose down --volumes --remove-orphans' EXIT

# Start the backend before the database, as can happen after a reboot. It must recover by itself.
docker compose up --detach --no-build --no-deps backend
sleep 6
docker compose up --detach --no-build --wait --wait-timeout 180
docker run --rm --ipc=host --user "$(id -u):$(id -g)" \
  --network "${COMPOSE_PROJECT_NAME}_default" \
  --env HOME=/tmp --env CI=1 --env BASE_URL=http://frontend:8080 \
  --volume "$PWD/tests/ui:/work" --workdir /work \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  sh -c 'npm ci --no-fund --no-audit && npx playwright test'
