#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
compose=(docker compose -p skillcheck-bi -f infra/compose.bi.yaml)
case "${1:-}" in
 down)
   BI_DB_PASSWORD=unused GRAFANA_ADMIN_PASSWORD=unused BI_READER_PASSWORD=unused "${compose[@]}" down -v
   ;;
 up)
   : "${GRAFANA_ADMIN_PASSWORD:?Set the Grafana admin password}"
   : "${BI_DB_PASSWORD:?Set the sandbox database password}"
   : "${BI_READER_PASSWORD:?Set the BI reader password}"
   : "${BI_SALT:?Set a stable pseudonymization salt}"
   "${compose[@]}" up -d --wait postgres
   psql=("${compose[@]}" exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres -d skillcheck)
   "${psql[@]}" < infra/bi/sql/900_sandbox_seed.sql
   "${psql[@]}" -v reader_password="$BI_READER_PASSWORD" < infra/bi/sql/000_roles.sql
   "${psql[@]}" -v source_schema=bi_sandbox -v salt="$BI_SALT" < infra/bi/sql/001_bi_views.sql
   "${compose[@]}" up -d grafana
   ;;
 *) echo "Usage: $0 up|down" >&2; exit 2 ;;
esac
