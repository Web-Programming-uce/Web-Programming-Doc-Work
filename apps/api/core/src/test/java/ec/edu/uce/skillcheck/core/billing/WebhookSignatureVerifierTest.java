package ec.edu.uce.skillcheck.core.billing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ec.edu.uce.skillcheck.core.error.InvalidWebhookSignatureException;
import ec.edu.uce.skillcheck.core.error.WebhookNotConfiguredException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

class WebhookSignatureVerifierTest {

    private static final String SECRET = "test-secret";
    private static final Instant NOW = Instant.ofEpochSecond(1_700_000_000L);
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final byte[] BODY =
            "{\"id\":\"evt_1\",\"type\":\"checkout.session.completed\"}".getBytes(StandardCharsets.UTF_8);

    private final WebhookSignatureVerifier verifier = new WebhookSignatureVerifier(SECRET, CLOCK);

    @Test
    void acceptsAValidSignature() {
        String header = WebhookSignatureVerifier.sign(SECRET, NOW, BODY);

        assertThatNoException().isThrownBy(() -> verifier.verify(BODY, header));
    }

    @Test
    void rejectsATamperedBody() {
        String header = WebhookSignatureVerifier.sign(SECRET, NOW, BODY);
        byte[] tampered = "{\"id\":\"evt_2\"}".getBytes(StandardCharsets.UTF_8);

        assertThatThrownBy(() -> verifier.verify(tampered, header))
                .isInstanceOf(InvalidWebhookSignatureException.class);
    }

    @Test
    void rejectsAnExpiredTimestamp() {
        String header = WebhookSignatureVerifier.sign(
                SECRET, NOW.minusSeconds(WebhookSignatureVerifier.TOLERANCE_SECONDS + 1), BODY);

        assertThatThrownBy(() -> verifier.verify(BODY, header))
                .isInstanceOf(InvalidWebhookSignatureException.class);
    }

    @Test
    void rejectsMalformedHeaders() {
        assertThatThrownBy(() -> verifier.verify(BODY, "v1=abc"))
                .isInstanceOf(InvalidWebhookSignatureException.class);
        assertThatThrownBy(() -> verifier.verify(BODY, "t=abc,v1=ff"))
                .isInstanceOf(InvalidWebhookSignatureException.class);
        assertThatThrownBy(() -> verifier.verify(BODY, null))
                .isInstanceOf(InvalidWebhookSignatureException.class);
    }

    @Test
    void requiresAConfiguredSecret() {
        WebhookSignatureVerifier unconfigured = new WebhookSignatureVerifier(" ", CLOCK);
        String header = WebhookSignatureVerifier.sign(SECRET, NOW, BODY);

        assertThatThrownBy(() -> unconfigured.verify(BODY, header))
                .isInstanceOf(WebhookNotConfiguredException.class);
    }

    @Test
    void springSelectsTheConfiguredConstructor() {
        // Regression: with two constructors and neither annotated, Spring fails the application
        // startup with "No default constructor found" even though the unit tests are green.
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.register(WebhookSignatureVerifier.class);
            context.refresh();

            assertThat(context.getBean(WebhookSignatureVerifier.class)).isNotNull();
        }
    }
}
