package ec.edu.uce.skillcheck.core.dashboard;

import java.util.List;

/**
 * Body of {@code GET /api/v1/dashboard/summary}.
 */
public record DashboardSummaryResponse(
        int attemptsTotal,
        int attemptsLast7Days,
        Double averageScore,
        Integer bestScore,
        String currentRank,
        List<ScoreByDay> scoreByDay,
        List<FillersByLanguage> fillersPer100ByLanguage) {
}
