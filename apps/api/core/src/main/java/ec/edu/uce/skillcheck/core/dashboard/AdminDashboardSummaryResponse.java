package ec.edu.uce.skillcheck.core.dashboard;

import java.util.Map;

/**
 * Body of {@code GET /api/v1/admin/dashboard/summary}. Never includes audio or transcripts.
 */
public record AdminDashboardSummaryResponse(
        int usersTotal,
        int attemptsTotal,
        Map<String, Integer> attemptsByStatus,
        Map<String, Double> avgScoreByLanguage) {
}
