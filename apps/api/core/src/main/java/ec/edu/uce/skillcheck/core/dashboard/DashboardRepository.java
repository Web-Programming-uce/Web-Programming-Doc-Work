package ec.edu.uce.skillcheck.core.dashboard;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Read port of the dashboard aggregates.
 */
public interface DashboardRepository {

    int countAttempts(String userId);

    int countAttemptsSince(String userId, Instant since);

    Double averageScore(String userId);

    Integer bestScore(String userId);

    String latestRank(String userId);

    List<ScoreByDay> scoreByDay(String userId);

    List<FillersByLanguage> fillersPer100ByLanguage(String userId);

    int countUsers();

    int countAllAttempts();

    Map<String, Integer> attemptsByStatus();

    Map<String, Double> averageScoreByLanguage();
}
