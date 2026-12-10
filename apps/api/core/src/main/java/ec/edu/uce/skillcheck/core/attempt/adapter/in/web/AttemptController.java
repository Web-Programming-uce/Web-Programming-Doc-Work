package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import ec.edu.uce.skillcheck.core.attempt.application.AttemptService;
import ec.edu.uce.skillcheck.core.attempt.application.AudioUploadCommand;
import ec.edu.uce.skillcheck.core.attempt.application.CreatedAttempt;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.error.AuthenticationRequiredException;
import ec.edu.uce.skillcheck.core.error.InvalidAttemptException;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.security.Principal;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * HTTP adapter of the attempt module.
 *
 * <p>The owning user is taken from {@link Principal#getName()}, which is the JWT {@code sub}. A
 * missing principal is rejected with 401 so the module is safe even before the security filter
 * chain is present.</p>
 */
@RestController
@RequestMapping("/api/v1/attempts")
public class AttemptController {

    private static final int SIGNATURE_BYTES = 12;

    private final AttemptService attemptService;

    public AttemptController(AttemptService attemptService) {
        this.attemptService = attemptService;
    }

    @PostMapping
    public ResponseEntity<AttemptCreatedResponse> create(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestBody(required = false) CreateAttemptRequest request,
            Principal principal) {
        String userId = requireUser(principal);
        UUID key = parseIdempotencyKey(idempotencyKey);
        if (request == null || request.challengeId() == null || request.challengeId().isBlank()) {
            throw new InvalidAttemptException("challengeId is required.");
        }

        CreatedAttempt result = attemptService.create(userId, request.challengeId(), key);
        AttemptCreatedResponse body = AttemptCreatedResponse.from(result.attempt());
        if (!result.created()) {
            return ResponseEntity.ok(body);
        }
        return ResponseEntity
                .created(URI.create("/api/v1/attempts/" + result.attempt().getId()))
                .body(body);
    }

    @PutMapping(
            value = "/{id}/audio",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AttemptUploadedResponse> uploadAudio(
            @PathVariable UUID id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "durationMs", required = false) Integer durationMs,
            Principal principal) {
        String userId = requireUser(principal);
        AudioUploadCommand command = new AudioUploadCommand(
                file.getContentType(),
                file.getSize(),
                readSignature(file),
                file::getInputStream,
                durationMs);
        Attempt attempt = attemptService.uploadAudio(userId, id, command);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(AttemptUploadedResponse.from(attempt));
    }

    @GetMapping
    public AttemptPageResponse list(
            @RequestParam(required = false) String challengeId,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) AttemptStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Principal principal) {
        String userId = requireUser(principal);
        Page<Attempt> result = attemptService.list(userId, challengeId, language, status, page, size);
        return new AttemptPageResponse(
                result.getContent().stream().map(AttemptSummaryResponse::from).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AttemptResponse> get(@PathVariable UUID id, Principal principal) {
        AttemptResponse attempt = AttemptResponse.from(attemptService.getDetail(requireUser(principal), id));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(attempt);
    }

    private static String requireUser(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().isBlank()) {
            throw new AuthenticationRequiredException();
        }
        return principal.getName();
    }

    private static UUID parseIdempotencyKey(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new InvalidAttemptException("Idempotency-Key must be a valid UUID.");
        }
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException ex) {
            throw new InvalidAttemptException("Idempotency-Key must be a valid UUID.");
        }
    }

    private static byte[] readSignature(MultipartFile file) {
        try (InputStream content = file.getInputStream()) {
            return content.readNBytes(SIGNATURE_BYTES);
        } catch (IOException ex) {
            throw new InvalidAttemptException("The uploaded audio could not be read.");
        }
    }
}
