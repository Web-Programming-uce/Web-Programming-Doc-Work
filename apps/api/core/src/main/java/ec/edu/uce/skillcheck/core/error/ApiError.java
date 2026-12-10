package ec.edu.uce.skillcheck.core.error;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;

/**
 * Controlled JSON error body. Never carries stack traces or internal exception details.
 */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        @JsonInclude(JsonInclude.Include.NON_EMPTY) List<FieldErrorDetail> fieldErrors) {

    public ApiError(Instant timestamp, int status, String error, String message, String path) {
        this(timestamp, status, error, message, path, null);
    }

    /**
     * One invalid field, as reported by Bean Validation.
     */
    public record FieldErrorDetail(String field, String message) {
    }
}
