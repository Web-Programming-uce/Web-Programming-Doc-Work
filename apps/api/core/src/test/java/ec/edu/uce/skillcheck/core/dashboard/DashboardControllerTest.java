package ec.edu.uce.skillcheck.core.dashboard;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import ec.edu.uce.skillcheck.core.security.JwtDecoderConfig;
import ec.edu.uce.skillcheck.core.security.RestAccessDeniedHandler;
import ec.edu.uce.skillcheck.core.security.RestAuthenticationEntryPoint;
import ec.edu.uce.skillcheck.core.security.SecurityConfig;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DashboardController.class)
@Import({
        SecurityConfig.class,
        JwtDecoderConfig.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class
})
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardService dashboardService;

    @Test
    void returnsTheSummaryOfTheAuthenticatedUser() throws Exception {
        given(dashboardService.summary("user-1")).willReturn(new DashboardSummaryResponse(
                12,
                4,
                71.46,
                93,
                "DIAMOND",
                List.of(new ScoreByDay("2026-12-07", 78.5)),
                List.of(new FillersByLanguage("ES", 3.25))));

        mockMvc.perform(get("/api/v1/dashboard/summary")
                        .with(SecurityMockMvcRequestPostProcessors.jwt().jwt(jwt -> jwt.subject("user-1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptsTotal").value(12))
                .andExpect(jsonPath("$.attemptsLast7Days").value(4))
                .andExpect(jsonPath("$.averageScore").value(71.46))
                .andExpect(jsonPath("$.bestScore").value(93))
                .andExpect(jsonPath("$.currentRank").value("DIAMOND"))
                .andExpect(jsonPath("$.scoreByDay[0].date").value("2026-12-07"))
                .andExpect(jsonPath("$.scoreByDay[0].avg").value(78.5))
                .andExpect(jsonPath("$.fillersPer100ByLanguage[0].language").value("ES"))
                .andExpect(jsonPath("$.fillersPer100ByLanguage[0].value").value(3.25));

        verify(dashboardService).summary("user-1");
    }

    @Test
    void rejectsAnAnonymousRequest() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard/summary"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }
}
