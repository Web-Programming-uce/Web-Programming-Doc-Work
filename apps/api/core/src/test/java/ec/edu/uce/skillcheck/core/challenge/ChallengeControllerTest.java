package ec.edu.uce.skillcheck.core.challenge;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.common.PageResponse;
import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ChallengeController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class ChallengeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ChallengeService challengeService;

    private static ChallengeResponse response(String id, String title, int duration) {
        return new ChallengeResponse(
                id, title, "Description", "ES", duration, Difficulty.EASY, Objective.PRESENTATION, true);
    }

    @Test
    void listChallengesReturnsCatalogFromService() throws Exception {
        given(challengeService.listChallenges()).willReturn(List.of(
                response("intro", "Title A", 60),
                response("project", "Title B", 90)));

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value("intro"))
                .andExpect(jsonPath("$[0].difficulty").value("EASY"))
                .andExpect(jsonPath("$[0].objective").value("PRESENTATION"))
                .andExpect(jsonPath("$[0].active").value(true))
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
    void searchReturnsPageEnvelope() throws Exception {
        given(challengeService.search("talk", "ES", Difficulty.EASY, Objective.PRESENTATION, 0, 10, "title,asc"))
                .willReturn(new PageResponse<>(List.of(response("intro", "Title A", 60)), 0, 10, 1, 1));

        mockMvc.perform(get("/api/v1/challenges/search")
                        .param("q", "talk")
                        .param("language", "ES")
                        .param("difficulty", "EASY")
                        .param("objective", "PRESENTATION"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void createReturns201WithLocationHeader() throws Exception {
        given(challengeService.create(org.mockito.ArgumentMatchers.any(ChallengeRequest.class)))
                .willReturn(response("new-challenge", "New", 60));

        mockMvc.perform(post("/api/v1/challenges")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"id":"new-challenge","title":"New","description":"Desc",
                                 "language":"EN","durationSeconds":60,
                                 "difficulty":"HARD","objective":"GROUP"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/v1/challenges/new-challenge"))
                .andExpect(jsonPath("$.id").value("new-challenge"));
    }

    @Test
    void createRejectsInvalidDurationWithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/v1/challenges")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"id":"bad challenge","title":"","language":"ES","durationSeconds":30}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors", hasSize(3)));
    }

    @Test
    void deleteReturns204() throws Exception {
        mockMvc.perform(delete("/api/v1/challenges/intro"))
                .andExpect(status().isNoContent());
    }

    @Test
    void databaseFailureReturnsControlledJsonErrorWithoutStackTrace() throws Exception {
        given(challengeService.listChallenges())
                .willThrow(new DataAccessResourceFailureException("connection refused to internal-host"));

        mockMvc.perform(get("/api/v1/challenges"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(503))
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
        mockMvc.perform(patch("/api/v1/challenges"))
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
