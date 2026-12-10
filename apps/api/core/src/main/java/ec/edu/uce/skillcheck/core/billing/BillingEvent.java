package ec.edu.uce.skillcheck.core.billing;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Minimal test-mode billing event accepted by the signed webhook.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record BillingEvent(String id, String type, boolean livemode, Data data) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Data(String userId) {
    }
}
