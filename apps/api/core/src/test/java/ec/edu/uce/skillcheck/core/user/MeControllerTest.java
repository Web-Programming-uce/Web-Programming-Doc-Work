package ec.edu.uce.skillcheck.core.user;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(MeController.class)
@Import({
        SecurityConfig.class,
        JwtDecoderConfig.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class
})
class MeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    private static MeResponse profile() {
        return new MeResponse(
                "user-1",
                "learner@skillcheck.test",
                "Learner",
                List.of("USER"),
                "FREE",
                new MeResponse.Preferences("ES", 7, false));
    }

    @Test
    void returnsProfileOfTheAuthenticatedSubject() throws Exception {
        given(userService.getMe("user-1", "learner@skillcheck.test", "Learner", List.of("USER")))
                .willReturn(profile());

        mockMvc.perform(get("/api/v1/me")
                        .with(jwt()
                                .jwt(token -> token
                                        .subject("user-1")
                                        .claim("email", "learner@skillcheck.test")
                                        .claim("name", "Learner"))
                                .authorities(new SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("user-1"))
                .andExpect(jsonPath("$.entitlement").value("FREE"))
                .andExpect(jsonPath("$.preferences.audioRetentionDays").value(7))
                .andExpect(jsonPath("$.roles[0]").value("USER"));
    }

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updatesPreferences() throws Exception {
        given(userService.updatePreferences(eq("user-1"), any(), any(), any(), any()))
                .willReturn(new MeResponse(
                        "user-1",
                        "learner@skillcheck.test",
                        "Learner",
                        List.of("USER"),
                        "FREE",
                        new MeResponse.Preferences("EN", 14, true)));

        mockMvc.perform(put("/api/v1/me/preferences")
                        .with(jwt()
                                .jwt(token -> token.subject("user-1"))
                                .authorities(new SimpleGrantedAuthority("ROLE_USER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"preferredLanguage":"EN","audioRetentionDays":14,"weeklyReportOptIn":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferences.preferredLanguage").value("EN"))
                .andExpect(jsonPath("$.preferences.audioRetentionDays").value(14));
    }

    @Test
    void rejectsOutOfRangeRetention() throws Exception {
        mockMvc.perform(put("/api/v1/me/preferences")
                        .with(jwt().jwt(token -> token.subject("user-1")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"preferredLanguage":"ES","audioRetentionDays":0,"weeklyReportOptIn":false}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("audioRetentionDays"));
    }
}
