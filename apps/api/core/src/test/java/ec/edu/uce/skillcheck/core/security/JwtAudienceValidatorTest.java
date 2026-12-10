package ec.edu.uce.skillcheck.core.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

class JwtAudienceValidatorTest {

    private static Jwt token(List<String> audience) {
        return Jwt.withTokenValue("token")
                .header("alg", "RS256")
                .subject("user-1")
                .audience(audience)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(300))
                .build();
    }

    @Test
    void acceptsTokenWithRequiredAudience() {
        OAuth2TokenValidatorResult result =
                new JwtAudienceValidator("skillcheck-api").validate(token(List.of("skillcheck-api")));

        assertThat(result.hasErrors()).isFalse();
    }

    @Test
    void rejectsTokenWithAnotherAudience() {
        OAuth2TokenValidatorResult result =
                new JwtAudienceValidator("skillcheck-api").validate(token(List.of("account")));

        assertThat(result.hasErrors()).isTrue();
    }
}
