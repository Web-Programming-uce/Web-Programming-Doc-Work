#!/bin/sh
# WP-106 Qdrant initialisation for SkillCheck (DEV). Idempotent:
# - creates collection knowledge_v1 (Cosine, size EMBEDDING_DIM) only if missing;
# - ensures keyword payload indexes used by ACL filters before vector search.
# Runs in the one-shot qdrant-init service (curlimages/curl). POSIX sh only.
set -eu

: "${QDRANT_URL:?QDRANT_URL is required}"
: "${QDRANT_API_KEY:?QDRANT_API_KEY is required}"
DIM="${EMBEDDING_DIM:-1536}"
COLLECTION="knowledge_v1"

# Keep the API key out of curl's argv: pass the header through a private file.
umask 077
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
printf 'api-key: %s\n' "$QDRANT_API_KEY" > "$WORK/headers"

# request METHOD PATH [JSON_BODY] -> prints the HTTP status; body in $WORK/body
request() {
  if [ $# -ge 3 ]; then
    curl -sS --max-time 10 -o "$WORK/body" -w '%{http_code}' -X "$1" \
      -H @"$WORK/headers" -H 'Content-Type: application/json' \
      --data "$3" "$QDRANT_URL$2"
  else
    curl -sS --max-time 10 -o "$WORK/body" -w '%{http_code}' -X "$1" \
      -H @"$WORK/headers" "$QDRANT_URL$2"
  fi
}

status="$(request GET "/collections/$COLLECTION")"
case "$status" in
  200)
    echo "qdrant-init: collection $COLLECTION already exists, not recreated"
    ;;
  404)
    status="$(request PUT "/collections/$COLLECTION" \
      "{\"vectors\":{\"size\":$DIM,\"distance\":\"Cosine\"}}")"
    if [ "$status" != 200 ]; then
      echo "qdrant-init: create $COLLECTION failed with HTTP $status: $(cat "$WORK/body")" >&2
      exit 1
    fi
    echo "qdrant-init: collection $COLLECTION created (Cosine, size $DIM)"
    ;;
  *)
    echo "qdrant-init: GET $COLLECTION returned HTTP $status: $(cat "$WORK/body")" >&2
    exit 1
    ;;
esac

# Creating an existing payload index is accepted by Qdrant (no-op update).
for field in owner_id visibility review_status language; do
  status="$(request PUT "/collections/$COLLECTION/index?wait=true" \
    "{\"field_name\":\"$field\",\"field_schema\":\"keyword\"}")"
  if [ "$status" != 200 ]; then
    echo "qdrant-init: payload index $field failed with HTTP $status: $(cat "$WORK/body")" >&2
    exit 1
  fi
  echo "qdrant-init: payload index $field (keyword) ready"
done

echo "qdrant-init: done"
