package ec.edu.uce.skillcheck.core.dashboard;

import ec.edu.uce.skillcheck.core.error.AuthenticationRequiredException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Service;

/**
 * Builds the user and admin dashboard summaries from the read port.
 */
@Service
public class DashboardService {

    private final DashboardRepository repository;

    public DashboardService(DashboardRepository repository) {
        this.repository = repository;
    }

    public DashboardSummaryResponse summary(String userId) {
        requireUser(userId);
        return new DashboardSummaryResponse(
                repository.countAttempts(userId),
                repository.countAttemptsSince(userId, Instant.now().minus(7, ChronoUnit.DAYS)),
                round(repository.averageScore(userId)),
                repository.bestScore(userId),
                repository.latestRank(userId),
                repository.scoreByDay(userId),
                repository.fillersPer100ByLanguage(userId));
    }

    public AdminDashboardSummaryResponse adminSummary() {
        return new AdminDashboardSummaryResponse(
                repository.countUsers(),
                repository.countAllAttempts(),
                repository.attemptsByStatus(),
                repository.averageScoreByLanguage());
    }

    private static void requireUser(String userId) {
        if (userId == null || userId.isBlank()) {
            throw new AuthenticationRequiredException();
        }
    }

    private static Double round(Double value) {
        return value == null ? null : Math.round(value * 100.0) / 100.0;
    }
}
