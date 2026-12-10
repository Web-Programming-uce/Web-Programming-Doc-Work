package ec.edu.uce.skillcheck.core.billing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ec.edu.uce.skillcheck.core.error.InvalidWebhookException;
import org.junit.jupiter.api.Test;

class BillingServiceTest {

    private final BillingRepository repository = mock(BillingRepository.class);
    private final BillingService service = new BillingService(repository);

    private static BillingEvent checkout(String id, String userId, boolean livemode) {
        return new BillingEvent(id, BillingService.CHECKOUT_COMPLETED, livemode,
                new BillingEvent.Data(userId));
    }

    @Test
    void upgradesThePlanOnCheckout() {
        when(repository.recordEvent("evt_1", BillingService.CHECKOUT_COMPLETED)).thenReturn(true);

        String status = service.process(checkout("evt_1", "user-1", false));

        assertThat(status).isEqualTo("processed");
        verify(repository).upgradeToDemoPremium("user-1");
    }

    @Test
    void returnsDuplicateWithoutUpgradingAgain() {
        when(repository.recordEvent("evt_1", BillingService.CHECKOUT_COMPLETED)).thenReturn(false);

        String status = service.process(checkout("evt_1", "user-1", false));

        assertThat(status).isEqualTo("duplicate");
        verify(repository, never()).upgradeToDemoPremium("user-1");
    }

    @Test
    void ignoresOtherEventTypes() {
        when(repository.recordEvent("evt_2", "invoice.paid")).thenReturn(true);

        String status = service.process(new BillingEvent("evt_2", "invoice.paid", false, null));

        assertThat(status).isEqualTo("ignored");
        verify(repository, never()).upgradeToDemoPremium("user-1");
    }

    @Test
    void rejectsLiveModeEvents() {
        assertThatThrownBy(() -> service.process(checkout("evt_3", "user-1", true)))
                .isInstanceOf(InvalidWebhookException.class)
                .hasMessageContaining("Live-mode");
        verify(repository, never()).recordEvent("evt_3", BillingService.CHECKOUT_COMPLETED);
    }

    @Test
    void rejectsACompletedCheckoutWithoutUser() {
        assertThatThrownBy(() -> service.process(checkout("evt_4", " ", false)))
                .isInstanceOf(InvalidWebhookException.class);
        verify(repository, never()).recordEvent("evt_4", BillingService.CHECKOUT_COMPLETED);
    }

    @Test
    void rejectsPayloadsWithoutIdOrType() {
        assertThatThrownBy(() -> service.process(new BillingEvent(" ", "invoice.paid", false, null)))
                .isInstanceOf(InvalidWebhookException.class);
        assertThatThrownBy(() -> service.process(new BillingEvent("evt_5", null, false, null)))
                .isInstanceOf(InvalidWebhookException.class);
    }
}
