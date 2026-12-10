#!/bin/sh
set -eu

fail() {
    printf 'SkillCheck web configuration: %s\n' "$1" >&2
    exit 1
}

match_csp_sources() {
    # Reject whitespace other than ASCII spaces, and characters with Nginx or CSP syntax.
    case "$1" in *[!a-zA-Z0-9:./\ -]*) return 1 ;; esac
    printf '%s\n' "$1" | grep -Eq "$2"
}

target=${SKILLCHECK_ENV:-development}
image_target=${SKILLCHECK_IMAGE_ENV:-development}
issuer=${KEYCLOAK_ISSUER_URI:-}
oidc_origin=${SKILLCHECK_CSP_OIDC_ORIGIN:-}
ws_origins=${SKILLCHECK_CSP_WS_ORIGINS:-}

[ "$target" = "$image_target" ] || fail "runtime and bundled deployment environments must match"
[ "$issuer" = "${SKILLCHECK_IMAGE_OIDC_AUTHORITY:-}" ] || fail "runtime issuer must match the bundled authority"
case "$issuer" in
    "") [ -z "$oidc_origin" ] || fail "CSP issuer origin requires an OIDC authority" ;;
    "${oidc_origin}/"*) ;;
    *) fail "CSP issuer origin must belong to the configured issuer" ;;
esac

host='[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]{1,5})?'
case "$target" in
    qa|production)
        match_csp_sources "$oidc_origin" "^https://$host\$" || fail "an exact HTTPS issuer origin is required"
        match_csp_sources "$ws_origins" "^wss://$host\$" || fail "an exact WSS ingress origin is required"
        ;;
    development|test)
        [ -z "$oidc_origin" ] || match_csp_sources "$oidc_origin" '^http://127\.0\.0\.1:[0-9]{1,5}$' ||
            fail "DEV issuer must use the loopback authority"
        ws_loopback='ws://(127\.0\.0\.1|localhost):[0-9]{1,5}'
        [ -z "$ws_origins" ] || match_csp_sources "$ws_origins" "^$ws_loopback( $ws_loopback)*\$" ||
            fail "DEV WebSocket origins must use loopback"
        ;;
    *) fail "unknown deployment environment" ;;
esac
