package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.attempt.application.AttemptService;
import ec.edu.uce.skillcheck.core.attempt.application.AttemptDetail;
import ec.edu.uce.skillcheck.core.attempt.application.AudioUploadCommand;
import ec.edu.uce.skillcheck.core.attempt.application.CreatedAttempt;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.error.AttemptNotFoundException;
import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import ec.edu.uce.skillcheck.core.error.InvalidAttemptException;
import ec.edu.uce.skillcheck.core.error.PremiumPracticeRequiredException;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;
import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.SpeechRank;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AttemptController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AttemptControllerTest {

    private static final byte[] WEBM = {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0, 0, 0, 0, 0, 0, 0, 0};

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AttemptService attemptService;

    private static Attempt created() {
        return new Attempt("user-1", "intro", "ES", UUID.randomUUID(), Instant.now().plusSeconds(604_800));
    }

    @Test
    void createReturns201WithLocation() throws Exception {
        Attempt attempt = created();
        given(attemptService.create(eq("user-1"), eq("intro"), any(UUID.class)))
                .willReturn(new CreatedAttempt(attempt, true));

        mockMvc.perform(post("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"intro\"}"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/v1/attempts/" + attempt.getId()))
                .andExpect(jsonPath("$.id").value(attempt.getId().toString()))
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andExpect(jsonPath("$.challengeId").value("intro"));
    }

    @Test
    void replayingTheIdempotencyKeyReturns200() throws Exception {
        Attempt attempt = created();
        given(attemptService.create(eq("user-1"), eq("intro"), any(UUID.class)))
                .willReturn(new CreatedAttempt(attempt, false));

        mockMvc.perform(post("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"intro\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(attempt.getId().toString()));
    }

    @Test
    void missingIdempotencyKeyReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"intro\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Idempotency-Key must be a valid UUID."));
    }

    @Test
    void invalidIdempotencyKeyReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .header("Idempotency-Key", "not-a-uuid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"intro\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void missingPrincipalReturns401() throws Exception {
        mockMvc.perform(post("/api/v1/attempts")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"intro\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication is required."));
    }

    @Test
    void uploadReturns202WithUploadedStatus() throws Exception {
        Attempt attempt = created();
        attempt.audioUploaded("attempts/user-1/audio.webm", 75_000, attempt.getExpiresAt());
        given(attemptService.uploadAudio(eq("user-1"), eq(attempt.getId()), any(AudioUploadCommand.class)))
                .willReturn(attempt);

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/v1/attempts/{id}/audio", attempt.getId())
                        .file(new MockMultipartFile("file", "audio.webm", "audio/webm", WEBM))
                        .param("durationMs", "75000")
                        .principal(() -> "user-1"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").value(attempt.getId().toString()))
                .andExpect(jsonPath("$.status").value("UPLOADED"));
    }

    @Test
    void unsupportedAudioReturns400() throws Exception {
        Attempt attempt = created();
        given(attemptService.uploadAudio(eq("user-1"), eq(attempt.getId()), any(AudioUploadCommand.class)))
                .willThrow(new InvalidAttemptException("Unsupported audio format."));

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/v1/attempts/{id}/audio", attempt.getId())
                        .file(new MockMultipartFile("file", "audio.webm", "audio/webm", WEBM))
                        .param("durationMs", "75000")
                        .principal(() -> "user-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unsupported audio format."));
    }

    @Test
    void listReturnsPageEnvelope() throws Exception {
        Attempt attempt = created();
        given(attemptService.list("user-1", "intro", "ES", AttemptStatus.SCORED, 0, 10))
                .willReturn(new PageImpl<>(
                        List.of(attempt), PageRequest.of(0, 10), 1));

        mockMvc.perform(get("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .param("challengeId", "intro")
                        .param("language", "ES")
                        .param("status", "SCORED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void getReturnsTheOwnedAttempt() throws Exception {
        Attempt attempt = created();
        given(attemptService.getDetail("user-1", attempt.getId())).willReturn(new AttemptDetail(attempt, null));

        mockMvc.perform(get("/api/v1/attempts/{id}", attempt.getId())
                        .principal(() -> "user-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(attempt.getId().toString()))
                .andExpect(jsonPath("$.language").value("ES"))
                .andExpect(jsonPath("$.score").doesNotExist())
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test
    void returnsThePersistedContractForAnOwnedScoredAttempt() throws Exception {
        Attempt attempt = created();
        attempt.audioUploaded("private-key", 75_500, attempt.getExpiresAt());
        attempt.changeStatus(AttemptStatus.SCORED);
        ScoreRecord score = new ScoreRecord(
                attempt.getId(), 78, SpeechRank.PLATINUM, 100, 60, 80, 42, 3.25,
                "Synthetic transcript", "Pause before continuing.", "fake", "rule-based",
                "v1", "2026-12-08", List.of(new FillerResult.ConfirmedWord("eh", 2)),
                new ClarityResult(1, 0.5, 1, List.of(new ClarityResult.Evidence("mainIdea", "Evidence"))),
                Instant.now());
        given(attemptService.getDetail("user-1", attempt.getId())).willReturn(new AttemptDetail(attempt, score));

        mockMvc.perform(get("/api/v1/attempts/{id}", attempt.getId()).principal(() -> "user-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score.total").value(78))
                .andExpect(jsonPath("$.score.rank").value("PLATINUM"))
                .andExpect(jsonPath("$.score.duration.seconds").value(75.5))
                .andExpect(jsonPath("$.score.duration.score").value(100))
                .andExpect(jsonPath("$.score.fillers.per100Words").value(3.25))
                .andExpect(jsonPath("$.score.fillers.confirmed[0].word").value("eh"))
                .andExpect(jsonPath("$.score.clarity.evidence[0].span").value("Evidence"))
                .andExpect(jsonPath("$.score.transcript").value("Synthetic transcript"))
                .andExpect(jsonPath("$.score.tip").value("Pause before continuing."))
                .andExpect(jsonPath("$.score.methodology.stt").value("fake"))
                .andExpect(jsonPath("$.score.methodology.llm").value("rule-based"))
                .andExpect(jsonPath("$.score.methodology.promptVersion").value("v1"))
                .andExpect(jsonPath("$.score.methodology.rubricVersion").value("2026-12-08"))
                .andExpect(jsonPath("$.audioObjectKey").doesNotExist());
    }

    @Test
    void englishPracticeWithoutAnEntitlementReturns403() throws Exception {
        given(attemptService.create(eq("user-1"), eq("english-intro"), any(UUID.class)))
                .willThrow(new PremiumPracticeRequiredException());

        mockMvc.perform(post("/api/v1/attempts")
                        .principal(() -> "user-1")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"english-intro\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void someoneElsesAttemptReturns404() throws Exception {
        UUID id = UUID.randomUUID();
        given(attemptService.getDetail("user-1", id)).willThrow(new AttemptNotFoundException(id.toString()));

        mockMvc.perform(get("/api/v1/attempts/{id}", id)
                        .principal(() -> "user-1"))
                .andExpect(status().isNotFound());
    }

    @Test
    void invalidPathUuidReturns400() throws Exception {
        mockMvc.perform(get("/api/v1/attempts/not-a-uuid")
                        .principal(() -> "user-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The request parameters are not valid."));
    }
}
