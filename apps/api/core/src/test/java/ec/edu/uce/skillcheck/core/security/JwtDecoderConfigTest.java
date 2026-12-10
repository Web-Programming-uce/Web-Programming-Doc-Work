package ec.edu.uce.skillcheck.core.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

class JwtDecoderConfigTest {

    private static final String ISSUER = "https://identity.example.invalid/realms/test-fixture";
    private static final String JWKS = ISSUER + "/protocol/openid-connect/certs";
    private final JwtDecoderConfig config = new JwtDecoderConfig();

    @ParameterizedTest
    @ValueSource(strings = {"qa", "production"})
    void deploymentsRequireIssuerJwksAndAudience(String environment) {
        assertThatThrownBy(() -> config.jwtDecoder(environment, JWKS, "", "aud"))
                .hasMessageContaining("KEYCLOAK_ISSUER_URI");
        assertThatThrownBy(() -> config.jwtDecoder(environment, "", ISSUER, "aud"))
                .hasMessageContaining("KEYCLOAK_JWK_SET_URI");
        assertThatThrownBy(() -> config.jwtDecoder(environment, JWKS, ISSUER, ""))
                .hasMessageContaining("KEYCLOAK_AUDIENCE");
        assertThat(config.jwtDecoder(environment, JWKS, ISSUER, "aud"))
                .isInstanceOf(NimbusJwtDecoder.class);
    }

    @Test
    void deploymentsRequireHttpsAndRejectCredentialsInUrls() {
        assertThatThrownBy(() -> config.jwtDecoder("qa", JWKS.replace("https:", "http:"), ISSUER, "aud"))
                .hasMessageContaining("HTTPS");
        assertThatThrownBy(() -> config.jwtDecoder("qa", JWKS.replace("://", "://test@"), ISSUER, "aud"))
                .hasMessageContaining("credentials");
    }

    @Test
    void developmentWithoutIdentityStillRejectsBearerTokens() {
        assertThatThrownBy(() -> config.jwtDecoder("development", "", "", "").decode("local-token"))
                .isInstanceOf(JwtException.class);
    }
}
