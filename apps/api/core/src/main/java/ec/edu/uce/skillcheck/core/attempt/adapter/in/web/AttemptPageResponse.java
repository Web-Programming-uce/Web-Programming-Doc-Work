package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import java.util.List;

/**
 * Page envelope used by the attempt history endpoint.
 */
public record AttemptPageResponse(
        List<AttemptSummaryResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages) {
}
