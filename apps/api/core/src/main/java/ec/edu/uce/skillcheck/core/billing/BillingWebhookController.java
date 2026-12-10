package ec.edu.uce.skillcheck.core.billing;

import com.fasterxml.jackson.databind.ObjectMapper;
import ec.edu.uce.skillcheck.core.error.InvalidWebhookException;
import java.io.IOException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Signed billing webhook. The raw body is read as bytes so the HMAC covers exactly what was sent.
 */
@RestController
@RequestMapping("/api/v1/webhooks")
public class BillingWebhookController {

    private final WebhookSignatureVerifier verifier;
    private final BillingService billingService;
    private final ObjectMapper objectMapper;

    public BillingWebhookController(
            WebhookSignatureVerifier verifier,
            BillingService billingService,
            ObjectMapper objectMapper) {
        this.verifier = verifier;
        this.billingService = billingService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/billing")
    public ResponseEntity<WebhookResult> receive(
            @RequestHeader(value = "X-SkillCheck-Signature", required = false) String signature,
            @RequestBody(required = false) byte[] rawBody) {
        verifier.verify(rawBody, signature);

        BillingEvent event;
        try {
            event = objectMapper.readValue(rawBody, BillingEvent.class);
        } catch (IOException ex) {
            throw new InvalidWebhookException("The webhook payload is not valid.");
        }

        return ResponseEntity.ok(new WebhookResult(billingService.process(event)));
    }
}
