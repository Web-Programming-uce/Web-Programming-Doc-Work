package ec.edu.uce.skillcheck.core.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * Guards the committed {@code docs/api/openapi.json} against the shared contract.
 *
 * <p>The document is generated once from the running application and committed; this test is what
 * fails when a contract path is removed, renamed or documented without a summary.</p>
 */
class OpenApiContractTest {

    private static final Map<String, List<String>> CONTRACT = contract();

    private static Map<String, List<String>> contract() {
        Map<String, List<String>> paths = new LinkedHashMap<>();
        paths.put("/api/v1/challenges", List.of("get", "post"));
        paths.put("/api/v1/challenges/search", List.of("get"));
        paths.put("/api/v1/challenges/{id}", List.of("get", "put", "delete"));
        paths.put("/api/v1/me", List.of("get"));
        paths.put("/api/v1/me/preferences", List.of("put"));
        paths.put("/api/v1/attempts", List.of("post", "get"));
        paths.put("/api/v1/attempts/{id}", List.of("get"));
        paths.put("/api/v1/attempts/{id}/audio", List.of("put"));
        paths.put("/api/v1/dashboard/summary", List.of("get"));
        paths.put("/api/v1/admin/dashboard/summary", List.of("get"));
        paths.put("/api/v1/webhooks/billing", List.of("post"));
        paths.put("/ws/attempts", List.of("get"));
        paths.put("/api/v1/instance", List.of("get"));
        paths.put("/actuator/health", List.of("get"));
        return paths;
    }

    private final JsonNode document = readDocument();

    @Test
    void everyContractPathAndMethodIsDocumented() {
        JsonNode paths = document.path("paths");

        CONTRACT.forEach((path, methods) -> {
            assertThat(paths.has(path))
                    .as("the contract path %s must be documented", path)
                    .isTrue();
            for (String method : methods) {
                JsonNode operation = paths.path(path).path(method);
                assertThat(operation.isObject())
                        .as("%s %s must be documented", method.toUpperCase(), path)
                        .isTrue();
                assertThat(operation.path("summary").asText())
                        .as("%s %s needs a summary", method.toUpperCase(), path)
                        .isNotBlank();
                assertThat(operation.path("description").asText())
                        .as("%s %s needs a description", method.toUpperCase(), path)
                        .isNotBlank();
            }
        });
    }

    @Test
    void declaresBearerAuthenticationAndTheModuleTags() {
        JsonNode scheme = document.path("components").path("securitySchemes").path("bearerAuth");

        assertThat(scheme.path("type").asText()).isEqualTo("http");
        assertThat(scheme.path("scheme").asText()).isEqualTo("bearer");
        assertThat(scheme.path("bearerFormat").asText()).isEqualTo("JWT");

        List<String> tags = new java.util.ArrayList<>();
        document.path("tags").forEach(tag -> tags.add(tag.path("name").asText()));
        assertThat(tags).contains(
                "Challenges", "Attempts", "Evaluation", "Current user",
                "Dashboard", "Billing", "Realtime", "Operations");
    }

    @Test
    void documentsTheSecurityAndErrorShapes() {
        JsonNode schemas = document.path("components").path("schemas");

        assertThat(schemas.has("ApiError")).isTrue();
        assertThat(schemas.has("Score")).isTrue();
        assertThat(schemas.has("AttemptStatus")).isTrue();
        assertThat(schemas.path("AttemptStatus").path("enum").toString())
                .contains("CREATED", "UPLOADED", "PROCESSING", "SCORED", "REVIEW_REQUIRED", "FAILED");
        assertThat(schemas.path("ApiError").path("required").toString())
                .contains("timestamp", "status", "error", "message", "path");
    }

    @Test
    void documentsSlugCreationConflictAndProtectedPractice() {
        JsonNode create = document.at("/paths/~1api~1v1~1challenges/post");
        assertThat(create.at("/responses/409").isObject()).isTrue();
        assertThat(create.at("/requestBody/content/application~1json/schema/$ref").asText())
                .isEqualTo("#/components/schemas/ChallengeCreateRequest");
        assertThat(document.at("/components/schemas/ChallengeCreateRequest/allOf/1/required").toString())
                .isEqualTo("[\"id\"]");
        assertThat(document.at("/components/schemas/ChallengeSlug/pattern").asText())
                .isEqualTo("^[a-z0-9-]{3,64}$");
        assertThat(document.at("/paths/~1api~1v1~1attempts/post/responses/403").isObject()).isTrue();
    }

    @Test
    void documentsAnOptionalOwnedScoreAndARequiredMultipartBody() {
        JsonNode detail = document.at("/components/schemas/AttemptDetail/properties");
        assertThat(detail.at("/score/$ref").asText()).isEqualTo("#/components/schemas/Score");
        assertThat(detail.has("updatedAt")).isTrue();
        assertThat(detail.has("expiresAt")).isTrue();
        JsonNode audio = document.path("paths").path("/api/v1/attempts/{id}/audio").path("put");
        assertThat(audio.at("/requestBody/content/multipart~1form-data/schema/required").toString())
                .isEqualTo("[\"file\",\"durationMs\"]");
        assertThat(audio.at("/responses/403").isObject()).isTrue();
    }

    private static JsonNode readDocument() {
        Path document = locate();
        try {
            return new ObjectMapper().readTree(Files.readString(document));
        } catch (IOException ex) {
            throw new IllegalStateException("docs/api/openapi.json could not be read.", ex);
        }
    }

    /**
     * Walks up from the module directory so the test works from both the reactor and the module.
     */
    private static Path locate() {
        Path directory = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        for (int level = 0; level < 6 && directory != null; level++) {
            Path candidate = directory.resolve("docs").resolve("api").resolve("openapi.json");
            if (Files.isRegularFile(candidate)) {
                return candidate;
            }
            directory = directory.getParent();
        }
        throw new IllegalStateException("docs/api/openapi.json was not found from the working directory.");
    }
}
