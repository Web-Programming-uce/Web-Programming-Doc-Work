package ec.edu.uce.skillcheck.core.billing;

/**
 * Persistence port of the billing module.
 */
public interface BillingRepository {

    /**
     * Records the event. Returns {@code false} when the identifier was already processed.
     */
    boolean recordEvent(String eventId, String type);

    void upgradeToDemoPremium(String userId);
}
