package edu.uce.skillcheck.mobile;

import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/** In-memory validation for the single Android authorization pending in this process. */
final class NativeOAuthRequest {
    static final String REDIRECT_URI = "edu.uce.skillcheck.mobile:/oauth/callback";
    static final long TIMEOUT_MS = 5 * 60 * 1000L;

    private static final Pattern OPAQUE_ID = Pattern.compile("[A-Za-z0-9_-]{16,128}");
    private static final Pattern S256_CHALLENGE = Pattern.compile("[A-Za-z0-9_-]{43}");
    private static final Pattern REALM_PATH = Pattern.compile("(?:/[A-Za-z0-9._-]+)*/realms/[A-Za-z0-9._-]+");
    private static final String AUTH_ENDPOINT = "/protocol/openid-connect/auth";
    private static final String LOGOUT_ENDPOINT = "/protocol/openid-connect/logout";
    private static final List<String> AUTH_PARAMETERS = Arrays.asList(
            "client_id", "redirect_uri", "response_type", "response_mode", "scope",
            "state", "nonce", "code_challenge", "code_challenge_method", "prompt", "login_hint");
    private static final List<String> CALLBACK_PARAMETERS = Arrays.asList(
            "code", "state", "iss", "session_state", "kc_action_status", "error", "error_description", "error_uri");

    private final String state;
    private final String issuer;
    private final long expiresAt;
    private boolean finished;

    private NativeOAuthRequest(String state, String issuer, long now) {
        this.state = state;
        this.issuer = issuer;
        this.expiresAt = now + TIMEOUT_MS;
    }

    static NativeOAuthRequest parse(String value, String state, String pinnedIssuer, String pinnedClientId, long now) {
        if (state == null || !OPAQUE_ID.matcher(state).matches() || !hasValue(pinnedIssuer) || !hasValue(pinnedClientId)) {
            return null;
        }
        URI uri = parseUri(value);
        if (!pinnedIssuer.equals(issuerOf(uri, AUTH_ENDPOINT))) {
            return null;
        }
        Map<String, String> query = parseQuery(uri);
        if (query == null || !AUTH_PARAMETERS.containsAll(query.keySet())
                || !state.equals(query.get("state")) || !REDIRECT_URI.equals(query.get("redirect_uri"))
                || !"code".equals(query.get("response_type")) || !"S256".equals(query.get("code_challenge_method"))
                || !OPAQUE_ID.matcher(query.getOrDefault("nonce", "")).matches()
                || !S256_CHALLENGE.matcher(query.getOrDefault("code_challenge", "")).matches()
                || !Arrays.asList(query.getOrDefault("scope", "").split(" ")).contains("openid")
                || !"query".equals(query.getOrDefault("response_mode", "query"))
                || !pinnedClientId.equals(query.get("client_id"))) {
            return null;
        }
        return new NativeOAuthRequest(state, pinnedIssuer, now);
    }

    static boolean isSafeLogout(String value, String pinnedIssuer, String pinnedClientId) {
        URI uri = parseUri(value);
        if (!hasValue(pinnedIssuer) || !hasValue(pinnedClientId) || !pinnedIssuer.equals(issuerOf(uri, LOGOUT_ENDPOINT))) {
            return false;
        }
        Map<String, String> query = parseQuery(uri);
        return query != null && query.size() == 1 && pinnedClientId.equals(query.get("client_id"));
    }

    boolean consume(String value, long now) {
        if (finished || now >= expiresAt || value == null || !value.startsWith(REDIRECT_URI + "?")) {
            return false;
        }
        URI uri = parseUri(value);
        Map<String, String> query = parseQuery(uri);
        if (query == null || !CALLBACK_PARAMETERS.containsAll(query.keySet())
                || !state.equals(query.get("state"))
                || !issuer.equals(query.get("iss"))
                || query.containsKey("code") == query.containsKey("error")
                || !(hasValue(query.get("code")) || hasValue(query.get("error")))) {
            return false;
        }
        finished = true;
        return true;
    }

    void cancel() {
        finished = true;
    }

    private static boolean hasValue(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private static URI parseUri(String value) {
        if (value == null || value.length() > 16_384) {
            return null;
        }
        try {
            URI uri = new URI(value);
            return uri.getRawFragment() == null ? uri : null;
        } catch (URISyntaxException exception) {
            return null;
        }
    }

    private static String issuerOf(URI uri, String endpoint) {
        if (uri == null || !"https".equals(uri.getScheme()) || uri.getHost() == null
                || uri.getRawUserInfo() != null || uri.getPort() == 0 || uri.getPort() > 65_535) {
            return null;
        }
        String path = uri.getRawPath();
        if (path == null || !path.endsWith(endpoint) || !uri.normalize().getRawPath().equals(path)) {
            return null;
        }
        String realmPath = path.substring(0, path.length() - endpoint.length());
        return REALM_PATH.matcher(realmPath).matches() ? "https://" + uri.getRawAuthority() + realmPath : null;
    }

    private static Map<String, String> parseQuery(URI uri) {
        if (uri == null || uri.getRawQuery() == null) {
            return null;
        }
        Map<String, String> parameters = new HashMap<>();
        for (String pair : uri.getRawQuery().split("&", -1)) {
            int separator = pair.indexOf('=');
            if (separator <= 0) {
                return null;
            }
            try {
                String key = URLDecoder.decode(pair.substring(0, separator), "UTF-8");
                String value = URLDecoder.decode(pair.substring(separator + 1), "UTF-8");
                if (parameters.put(key, value) != null) {
                    return null;
                }
            } catch (IllegalArgumentException | UnsupportedEncodingException exception) {
                return null;
            }
        }
        return parameters;
    }
}
