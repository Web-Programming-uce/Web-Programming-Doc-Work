#!/usr/bin/env bash
set -euo pipefail

mkdir -p compose-evidence
exec > >(tee compose-evidence/smoke.txt) 2>&1

smoke() {
  python3 tests/smoke/smoke_gateway.py --base-url "$1" --wait 120 --attempts 10 --expected-catalog-size 3
}

database() {
  docker compose exec -T "$POSTGRES_SERVICE" sh -ec '
    export PGPASSWORD="${POSTGRES_PASSWORD:-}"
    exec psql -XAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "${POSTGRES_DB:-$POSTGRES_USER}"
  ' <<< "$1"
}

smoke "$GATEWAY_URL"
if [ -n "${WEB_PRESENT-apps/web}" ]; then
  curl --fail --silent --show-error --max-time 15 "$WEB_URL/" > compose-evidence/web-index.html
  grep -Eiq '<!doctype html|<html' compose-evidence/web-index.html
  smoke "$WEB_URL"
else
  echo "SKIPPED: web ingress (shared React module missing)"
fi

# The seeded Spanish catalog keeps exactly three rows; Sprint 3 adds English rows through V3,
# so the contract is three *active Spanish* challenges, not three total rows.
test "$(database "SELECT count(*) FROM challenges WHERE active AND language = 'ES'")" = 3
test "$(database "SELECT count(*) FROM flyway_schema_history WHERE success AND version IN ('1', '2')")" = 2
database 'CREATE TABLE skillcheck_ci_persistence (marker integer PRIMARY KEY); INSERT INTO skillcheck_ci_persistence VALUES (90);'
docker compose up -d --no-deps --force-recreate "$POSTGRES_SERVICE"
for attempt in $(seq 1 45); do
  if result=$(database 'SELECT marker FROM skillcheck_ci_persistence' 2>/dev/null) && [ "$result" = 90 ]; then
    echo "PostgreSQL persistence marker survived container replacement."
    database 'DROP TABLE skillcheck_ci_persistence'
    smoke "$GATEWAY_URL"
    exit 0
  fi
  sleep 2
done
echo "Database persistence or recovery failed." >&2
exit 1
