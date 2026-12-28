#!/usr/bin/env bash
# Usage: scan-image.sh IMAGE REPORT
# Saves a full report, then fails if the image has a critical vulnerability that has a fix.
set -euo pipefail

trivy() {
  docker run --rm --volume /var/run/docker.sock:/var/run/docker.sock --volume trivy-cache:/root/.cache/ \
    aquasec/trivy:0.77.0 image --quiet --scanners vuln --ignore-unfixed "$@"
}

trivy --severity HIGH,CRITICAL "$1" | tee "$2"
trivy --severity CRITICAL --exit-code 1 "$1" > /dev/null || {
  echo "FAILED: $1 has critical vulnerabilities."
  exit 1
}
echo "PASSED: $1 has no critical vulnerabilities."
