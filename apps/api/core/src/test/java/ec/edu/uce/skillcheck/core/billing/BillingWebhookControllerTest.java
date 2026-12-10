package ec.edu.uce.skillcheck.core.billing;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import ec.edu.uce.skillcheck.core.error.InvalidWebhookException;
import ec.edu.uce.skillcheck.core.error.InvalidWebhookSignatureException;
import ec.edu.uce.skillcheck.core.error.WebhookNotConfiguredException;
import ec.edu.uce.skillcheck.core.security.JwtDecoderConfig;
import ec.edu.uce.skillcheck.core.security.RestAccessDeniedHandler;
import ec.edu.uce.skillcheck.core.security.RestAuthenticationEntryPoint;
import ec.edu.uce.skillcheck.core.security.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(BillingWebhookController.class)
@Import({
        SecurityConfig.class,
        JwtDecoderConfig.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class
})
class BillingWebhookControllerTest {

    private static final String BODY =
            "{\"id\":\"evt_1\",\"type\":\"checkout.session.completed\",\"livemode\":false,"
                    + "\"data\":{\"userId\":\"user-1\"}}";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WebhookSignatureVerifier verifier;

    @MockitoBean
    private BillingService billingService;

    @Test
    void validEventReturnsProcessed() throws Exception {
        given(billingService.process(any(BillingEvent.class))).willReturn("processed");

        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=ff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("processed"));

        verify(verifier).verify(any(), any());
    }

    @Test
    void duplicateEventReturnsDuplicate() throws Exception {
        given(billingService.process(any(BillingEvent.class))).willReturn("duplicate");

        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=ff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("duplicate"));
    }

    @Test
    void invalidSignatureReturnsGeneric400() throws Exception {
        doThrow(new InvalidWebhookSignatureException()).when(verifier).verify(any(), any());

        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=bad")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The webhook signature is not valid."));

        verify(billingService, never()).process(any());
    }

    @Test
    void liveModeIsRejectedByTheService() throws Exception {
        given(billingService.process(any(BillingEvent.class)))
                .willThrow(new InvalidWebhookException("Live-mode billing events are not accepted."));

        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=ff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void missingSecretReturns503() throws Exception {
        doThrow(new WebhookNotConfiguredException()).when(verifier).verify(any(), any());

        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=ff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isServiceUnavailable());
    }

    @Test
    void malformedJsonReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/webhooks/billing")
                        .header("X-SkillCheck-Signature", "t=1,v1=ff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{not-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The webhook payload is not valid."));

        verify(billingService, never()).process(any());
    }
}
