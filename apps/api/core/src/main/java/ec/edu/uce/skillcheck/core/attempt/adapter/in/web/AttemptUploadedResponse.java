package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import java.util.UUID;

/**
 * Body of the 202 response after a successful audio upload.
 */
public record AttemptUploadedResponse(UUID id, String status) {

    static AttemptUploadedResponse from(Attempt attempt) {
        return new AttemptUploadedResponse(attempt.getId(), attempt.getStatus().name());
    }
}
