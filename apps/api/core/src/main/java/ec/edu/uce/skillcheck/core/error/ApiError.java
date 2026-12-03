package ec.edu.uce.skillcheck.core.error;

import java.time.Instant;

/**
 * Controlled JSON error body. Never carries stack traces or internal exception details.
 */
public record ApiError(Instant timestamp, int status, String error, String message, String path) {
}
