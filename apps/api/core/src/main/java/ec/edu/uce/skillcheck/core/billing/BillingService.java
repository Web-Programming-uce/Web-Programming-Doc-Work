package ec.edu.uce.skillcheck.core.billing;

import ec.edu.uce.skillcheck.core.error.InvalidWebhookException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Applies a verified billing event exactly once.
 */
@Service
public class BillingService {

    static final String CHECKOUT_COMPLETED = "checkout.session.completed";

    private final BillingRepository repository;

    public BillingService(BillingRepository repository) {
        this.repository = repository;
    }

    /**
     * @return {@code processed}, {@code duplicate} or {@code ignored}
     */
    @Transactional
    public String process(BillingEvent event) {
        if (event == null || event.id() == null || event.id().isBlank()
                || event.type() == null || event.type().isBlank()) {
            throw new InvalidWebhookException("The webhook payload is not valid.");
        }
        if (event.livemode()) {
            throw new InvalidWebhookException("Live-mode billing events are not accepted.");
        }

        String userId = event.data() == null ? null : event.data().userId();
        if (CHECKOUT_COMPLETED.equals(event.type()) && (userId == null || userId.isBlank())) {
            throw new InvalidWebhookException("The webhook payload is not valid.");
        }

        if (!repository.recordEvent(event.id(), event.type())) {
            return "duplicate";
        }
        if (!CHECKOUT_COMPLETED.equals(event.type())) {
            return "ignored";
        }
        repository.upgradeToDemoPremium(userId);
        return "processed";
    }
}
