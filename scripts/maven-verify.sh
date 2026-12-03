#!/usr/bin/env bash
set -euo pipefail

pom=${1:-apps/api/pom.xml}
log=${2:-maven-verify.log}

for attempt in 1 2 3; do
  if mvn -B -ntp -U -f "$pom" verify 2>&1 | tee "$log"; then
    exit 0
  else
    status=${PIPESTATUS[0]}
    if (( status == 0 )); then exit 1; fi
  fi
  if (( attempt == 3 )) ||
     grep -Eq 'COMPILATION ERROR|There are test failures|Tests run:.*(Failures|Errors): [1-9]' "$log" ||
     ! grep -Eiq '(transfer|download|resolve).*(status code: (429|503)|HTTP[^0-9]*(429|503)|429 Too Many Requests|503 Service Unavailable)' "$log"; then
    exit "$status"
  fi
  wait_seconds=$((attempt * 15))
  mv "$log" "${log%.log}-attempt-${attempt}.log"
  echo "Temporary Maven download failure on attempt $attempt. Retrying in $wait_seconds seconds."
  sleep "$wait_seconds"
done
