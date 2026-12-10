package ec.edu.uce.skillcheck.core.billing;

import ec.edu.uce.skillcheck.core.error.InvalidWebhookSignatureException;
import ec.edu.uce.skillcheck.core.error.WebhookNotConfiguredException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Verifies {@code X-SkillCheck-Signature: t=<unix>,v1=<hex>}.
 *
 * <p>{@code v1 = HMAC-SHA256(secret, t + "." + rawBody)} with a 300-second tolerance and a
 * constant-time comparison.</p>
 */
@Component
public class WebhookSignatureVerifier {

    private static final String ALGORITHM = "HmacSHA256";
    static final long TOLERANCE_SECONDS = 300;

    private final String secret;
    private final Clock clock;

    @Autowired
    public WebhookSignatureVerifier(
            @Value("${skillcheck.billing.webhook-secret:}") String secret) {
        this(secret, Clock.systemUTC());
    }

    WebhookSignatureVerifier(String secret, Clock clock) {
        this.secret = secret;
        this.clock = clock;
    }

    public void verify(byte[] rawBody, String header) {
        if (secret == null || secret.isBlank()) {
            throw new WebhookNotConfiguredException();
        }
        if (rawBody == null || header == null || header.isBlank()) {
            throw invalid();
        }

        String timestamp = null;
        String signature = null;
        for (String part : header.split(",")) {
            String[] pair = part.trim().split("=", 2);
            if (pair.length != 2) {
                continue;
            }
            if ("t".equals(pair[0])) {
                timestamp = pair[1].trim();
            } else if ("v1".equals(pair[0])) {
                signature = pair[1].trim();
            }
        }
        if (timestamp == null || signature == null) {
            throw invalid();
        }

        long seconds;
        try {
            seconds = Long.parseLong(timestamp);
        } catch (NumberFormatException ex) {
            throw invalid();
        }
        long now = clock.instant().getEpochSecond();
        if (Math.abs(now - seconds) > TOLERANCE_SECONDS) {
            throw invalid();
        }

        String expected = hmacHex(secret, seconds, rawBody);
        boolean matches = MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII),
                signature.toLowerCase().getBytes(StandardCharsets.US_ASCII));
        if (!matches) {
            throw invalid();
        }
    }

    static String hmacHex(String secret, long timestamp, byte[] rawBody) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            mac.update(Long.toString(timestamp).getBytes(StandardCharsets.US_ASCII));
            mac.update((byte) '.');
            mac.update(rawBody);
            return toHex(mac.doFinal());
        } catch (NoSuchAlgorithmException | java.security.InvalidKeyException ex) {
            throw new IllegalStateException("HMAC-SHA256 is not available.", ex);
        }
    }

    /**
     * Builds a valid header. Used by tests and by local webhook tooling.
     */
    public static String sign(String secret, Instant instant, byte[] rawBody) {
        long timestamp = instant.getEpochSecond();
        return "t=" + timestamp + ",v1=" + hmacHex(secret, timestamp, rawBody);
    }

    private static InvalidWebhookSignatureException invalid() {
        return new InvalidWebhookSignatureException();
    }

    private static String toHex(byte[] bytes) {
        StringBuilder hex = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) {
            hex.append(Character.forDigit((value >> 4) & 0xF, 16));
            hex.append(Character.forDigit(value & 0xF, 16));
        }
        return hex.toString();
    }
}
