package ec.edu.uce.skillcheck.core.attempt.domain;

import java.util.UUID;

/**
 * Emitted after the audio of an attempt has been committed to storage, so the evaluation engine
 * can start processing it.
 */
public record AttemptAudioUploadedEvent(UUID attemptId) {
}
