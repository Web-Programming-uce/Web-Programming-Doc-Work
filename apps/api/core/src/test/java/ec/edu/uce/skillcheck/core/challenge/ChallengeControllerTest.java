package ec.edu.uce.skillcheck.core.challenge;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ChallengeController.class)
@Import(GlobalExceptionHandler.class)
class ChallengeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ChallengeService challengeService;

    @Test
    void listChallengesReturnsCatalogFromService() throws Exception {
        given(challengeService.listChallenges()).willReturn(List.of(
                new ChallengeResponse("intro", "Title A", "Description A", "ES", 60),
                new ChallengeResponse("project", "Title B", "Description B", "ES", 90)));

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value("intro"))
                .andExpect(jsonPath("$[0].title").value("Title A"))
                .andExpect(jsonPath("$[0].description").value("Description A"))
                .andExpect(jsonPath("$[0].language").value("ES"))
                .andExpect(jsonPath("$[0].durationSeconds").value(60))
                .andExpect(jsonPath("$[1].id").value("project"))
                .andExpect(jsonPath("$[1].durationSeconds").value(90));
    }

    @Test
    void listChallengesReturnsEmptyArrayWhenCatalogIsEmpty() throws Exception {
        given(challengeService.listChallenges()).willReturn(List.of());

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void databaseFailureReturnsControlledJsonErrorWithoutStackTrace() throws Exception {
        given(challengeService.listChallenges())
                .willThrow(new DataAccessResourceFailureException("connection refused to internal-host"));

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.error").value("Service Unavailable"))
                .andExpect(jsonPath("$.message").value("The data store is temporarily unavailable."))
                .andExpect(jsonPath("$.path").value("/api/v1/challenges"))
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(content().string(not(containsString("internal-host"))))
                .andExpect(content().string(not(containsString("Exception"))));
    }

    @Test
    void unexpectedFailureReturnsGenericJsonError() throws Exception {
        given(challengeService.listChallenges()).willThrow(new IllegalStateException("secret detail"));

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("An unexpected error occurred."))
                .andExpect(content().string(not(containsString("secret detail"))));
    }

    @Test
    void unsupportedMethodReturnsJson405() throws Exception {
        mockMvc.perform(post("/api/v1/challenges"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
    }

    @Test
    void unknownPathReturnsJson404() throws Exception {
        mockMvc.perform(get("/api/v1/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.path").value("/api/v1/does-not-exist"));
    }
}
