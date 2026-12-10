package ec.edu.uce.skillcheck.core.security;

import java.net.URI;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/** Configures stateless token validation and validates the deployment profile during startup. */
@Configuration
public class JwtDecoderConfig {

    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${skillcheck.environment:development}") String environment,
            @Value("${skillcheck.security.jwk-set-uri:}") String jwkSetUri,
            @Value("${skillcheck.security.issuer-uri:}") String issuerUri,
            @Value("${skillcheck.security.audience:}") String audience) {
        boolean deployed = switch (environment.toLowerCase(Locale.ROOT)) {
            case "dev", "development", "test" -> false;
            case "qa", "prod", "production" -> true;
            default -> throw new IllegalStateException("SKILLCHECK_ENV is not a supported environment.");
        };
        if (!deployed && jwkSetUri.isBlank() && issuerUri.isBlank()) {
            return token -> {
                throw new JwtException("JWT validation is not configured.");
            };
        }

        requireEndpoint(issuerUri, "KEYCLOAK_ISSUER_URI", deployed);
        requireEndpoint(jwkSetUri, "KEYCLOAK_JWK_SET_URI", deployed);
        if (deployed && audience.isBlank()) {
            throw new IllegalStateException("KEYCLOAK_AUDIENCE is required in QA and production.");
        }

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuerUri),
                new JwtAudienceValidator(audience.isBlank() ? "skillcheck-api" : audience)));
        return decoder;
    }

    private static void requireEndpoint(String value, String name, boolean deployed) {
        URI uri;
        try {
            uri = URI.create(value);
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException(name + " must be a valid HTTP(S) URL.");
        }
        boolean validScheme = "https".equalsIgnoreCase(uri.getScheme())
                || (!deployed && "http".equalsIgnoreCase(uri.getScheme()));
        if (!validScheme || uri.getHost() == null || uri.getRawUserInfo() != null
                || uri.getRawFragment() != null || uri.getRawQuery() != null) {
            throw new IllegalStateException(name + " must be an absolute "
                    + (deployed ? "HTTPS" : "HTTP(S)") + " URL without credentials, query, or fragment.");
        }
    }
}
