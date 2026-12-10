package ec.edu.uce.skillcheck.core.security;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.challenge.ChallengeController;
import ec.edu.uce.skillcheck.core.challenge.ChallengeResponse;
import ec.edu.uce.skillcheck.core.challenge.ChallengeService;
import ec.edu.uce.skillcheck.core.challenge.Difficulty;
import ec.edu.uce.skillcheck.core.challenge.Objective;
import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ChallengeController.class)
@Import({
        SecurityConfig.class,
        JwtDecoderConfig.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class
})
class SecurityConfigTest {

    private static final String VALID_BODY = """
            {"id":"new-challenge","title":"New","description":"Desc",
             "language":"EN","durationSeconds":60,"difficulty":"EASY","objective":"GROUP"}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ChallengeService challengeService;

    @Test
    void publicCatalogDoesNotRequireToken() throws Exception {
        given(challengeService.listChallenges()).willReturn(List.of());

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isOk());
    }

    @Test
    void adminEndpointWithoutTokenReturns401Json() throws Exception {
        mockMvc.perform(post("/api/v1/challenges")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication is required."))
                .andExpect(jsonPath("$.path").value("/api/v1/challenges"));
    }

    @Test
    void userRoleCannotCreateChallenges() throws Exception {
        mockMvc.perform(post("/api/v1/challenges")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_USER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void adminRolePassesTheAdminRule() throws Exception {
        given(challengeService.create(any()))
                .willReturn(new ChallengeResponse(
                        "new-challenge", "New", "Desc", "EN", 60, Difficulty.EASY, Objective.GROUP, true));

        mockMvc.perform(post("/api/v1/challenges")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_BODY))
                .andExpect(status().isCreated());
    }

    @Test
    void instanceIdentityStaysPublicForTheLoadBalancerSmokeTest() throws Exception {
        mockMvc.perform(get("/api/v1/instance"))
                .andExpect(status().isNotFound());
    }
}
