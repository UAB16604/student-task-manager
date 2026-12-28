#!/usr/bin/env bash
# Runs the backend tests with a real, empty MongoDB and writes coverage/lcov.info for SonarQube.
set -euo pipefail

name="unit-tests-$$"
trap 'docker rm --force --volumes "$name" >/dev/null 2>&1; docker network rm "$name" >/dev/null 2>&1' EXIT

docker build --quiet --target test --tag task-backend-test app/backend
docker network create "$name" >/dev/null
docker run --detach --name "$name" --network "$name" --network-alias mongo mongo:8.0.40 >/dev/null

mkdir -p coverage
docker run --rm --network "$name" --user "$(id -u):$(id -g)" \
  --env MONGO_URI=mongodb://mongo:27017/tests --volume "$PWD/coverage:/app/coverage" \
  task-backend-test npm run test:coverage
sed -i 's#^SF:#SF:app/backend/#' coverage/lcov.info
