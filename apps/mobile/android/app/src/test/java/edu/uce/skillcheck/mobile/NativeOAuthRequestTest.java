package edu.uce.skillcheck.mobile;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class NativeOAuthRequestTest {
    private static final String STATE = "opaque-test-state-012345";
    private static final String NONCE = "opaque-test-nonce-012345";
    private static final String ISSUER = "https://id.example.test/realms/skillcheck";
    private static final String CLIENT_ID = "android";
    private static final String REDIRECT = "edu.uce.skillcheck.mobile:/oauth/callback";
    private static final String CALLBACK = REDIRECT + "?code=synthetic-code&state=" + STATE + "&iss=" + ISSUER;
    private static final String AUTH = ISSUER + "/protocol/openid-connect/auth?client_id=android"
            + "&redirect_uri=edu.uce.skillcheck.mobile%3A%2Foauth%2Fcallback&response_type=code"
            + "&scope=openid&state=" + STATE + "&nonce=" + NONCE + "&code_challenge_method=S256"
            + "&code_challenge=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

    @Test
    public void acceptsAnExternalHttpsRequestWithCodeNonceAndPkce() {
        assertNotNull(parse(AUTH));
        assertNull(parse(AUTH.replace("https:", "http:")));
        assertNull(parse(AUTH.replace("S256", "plain")));
        assertNull(parse(AUTH.replace("&nonce=" + NONCE, "")));
        assertNull(parse(AUTH + "&client_secret=unexpected"));
        assertNull(parse(AUTH + "&state=" + STATE));
    }

    @Test
    public void rejectsAValidBrowserRequestWithTheWrongNativeClientOrIssuer() {
        assertNull(parse(AUTH.replace("id.example.test", "other.example.test")));
        assertNull(parse(AUTH.replace("client_id=android", "client_id=web")));
        assertNull(NativeOAuthRequest.parse(AUTH, STATE, "", CLIENT_ID, 10));
        assertNull(NativeOAuthRequest.parse(AUTH, STATE, ISSUER, "", 10));
    }

    @Test
    public void enforcesExactCallbackStateAndIssuerWithoutConsumingOnFailure() {
        NativeOAuthRequest request = parse(AUTH);
        assertFalse(request.consume(CALLBACK + "&state=other", 11));
        assertFalse(request.consume(CALLBACK + "#code=synthetic", 11));
        assertFalse(request.consume(CALLBACK + "&access_token=unexpected", 11));
        assertFalse(request.consume(CALLBACK.replace("mobile:/", "mobile:///"), 11));
        assertFalse(request.consume(CALLBACK.replace(STATE, "unrelated-state"), 11));
        assertFalse(request.consume(CALLBACK.replace("&iss=" + ISSUER, ""), 11));
        assertFalse(request.consume(CALLBACK.replace(ISSUER, "https://other.example.test"), 11));
        assertTrue(request.consume(CALLBACK + "&session_state=opaque", 11));
        assertFalse(request.consume(CALLBACK, 11));
    }

    @Test
    public void expiresOrCancelsTheInMemoryRequest() {
        NativeOAuthRequest expired = parse(AUTH);
        assertFalse(expired.consume(CALLBACK, 10 + NativeOAuthRequest.TIMEOUT_MS));
        NativeOAuthRequest cancelled = parse(AUTH);
        cancelled.cancel();
        assertFalse(cancelled.consume(CALLBACK, 11));
    }

    @Test
    public void acceptsProviderCancellationAndRejectsAmbiguousResponses() {
        NativeOAuthRequest request = parse(AUTH);
        assertFalse(request.consume(CALLBACK + "&error=access_denied", 11));
        assertFalse(request.consume(REDIRECT + "?state=" + STATE, 11));
        assertTrue(request.consume(REDIRECT + "?state=" + STATE + "&error=access_denied&iss=" + ISSUER, 11));
        assertFalse(request.consume(CALLBACK, 11));
    }

    @Test
    public void logoutDoesNotAllowTokenHintsOrBrowserRedirects() {
        String logout = ISSUER + "/protocol/openid-connect/logout?client_id=android";
        assertTrue(safeLogout(logout));
        assertFalse(safeLogout(logout + "&id_token_hint=unexpected"));
        assertFalse(safeLogout(logout + "&post_logout_redirect_uri=" + REDIRECT));
        assertFalse(safeLogout(logout.replace("https:", "http:")));
        assertFalse(safeLogout(logout.replace("id.example.test", "other.example.test")));
        assertFalse(safeLogout(logout.replace("client_id=android", "client_id=web")));
        assertFalse(safeLogout("https://id.example.test/login?client_id=android"));
    }

    private static NativeOAuthRequest parse(String url) {
        return NativeOAuthRequest.parse(url, STATE, ISSUER, CLIENT_ID, 10);
    }

    private static boolean safeLogout(String url) {
        return NativeOAuthRequest.isSafeLogout(url, ISSUER, CLIENT_ID);
    }
}
