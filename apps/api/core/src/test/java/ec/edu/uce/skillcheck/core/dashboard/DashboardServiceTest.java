package ec.edu.uce.skillcheck.core.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import ec.edu.uce.skillcheck.core.error.AuthenticationRequiredException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class DashboardServiceTest {

    private final DashboardRepository repository = mock(DashboardRepository.class);
    private final DashboardService service = new DashboardService(repository);

    @Test
    void buildsThePersonalSummaryFromTheSeededAttemptsAndScores() {
        when(repository.countAttempts("user-1")).thenReturn(12);
        when(repository.countAttemptsSince(eq("user-1"), any())).thenReturn(4);
        when(repository.averageScore("user-1")).thenReturn(71.456);
        when(repository.bestScore("user-1")).thenReturn(93);
        when(repository.latestRank("user-1")).thenReturn("DIAMOND");
        when(repository.scoreByDay("user-1")).thenReturn(List.of(
                new ScoreByDay("2026-12-06", 65.0),
                new ScoreByDay("2026-12-07", 78.5)));
        when(repository.fillersPer100ByLanguage("user-1")).thenReturn(List.of(
                new FillersByLanguage("ES", 3.25),
                new FillersByLanguage("EN", 1.5)));

        DashboardSummaryResponse summary = service.summary("user-1");

        assertThat(summary.attemptsTotal()).isEqualTo(12);
        assertThat(summary.attemptsLast7Days()).isEqualTo(4);
        assertThat(summary.averageScore()).isEqualTo(71.46);
        assertThat(summary.bestScore()).isEqualTo(93);
        assertThat(summary.currentRank()).isEqualTo("DIAMOND");
        assertThat(summary.scoreByDay()).containsExactly(
                new ScoreByDay("2026-12-06", 65.0),
                new ScoreByDay("2026-12-07", 78.5));
        assertThat(summary.fillersPer100ByLanguage()).containsExactly(
                new FillersByLanguage("ES", 3.25),
                new FillersByLanguage("EN", 1.5));
    }

    @Test
    void keepsNullAggregatesForAUserWithoutAttempts() {
        when(repository.averageScore("user-1")).thenReturn(null);
        when(repository.bestScore("user-1")).thenReturn(null);
        when(repository.latestRank("user-1")).thenReturn(null);
        when(repository.scoreByDay("user-1")).thenReturn(List.of());
        when(repository.fillersPer100ByLanguage("user-1")).thenReturn(List.of());

        DashboardSummaryResponse summary = service.summary("user-1");

        assertThat(summary.averageScore()).isNull();
        assertThat(summary.bestScore()).isNull();
        assertThat(summary.currentRank()).isNull();
        assertThat(summary.scoreByDay()).isEmpty();
    }

    @Test
    void rejectsAnAnonymousPrincipal() {
        assertThatThrownBy(() -> service.summary("  "))
                .isInstanceOf(AuthenticationRequiredException.class);
    }

    @Test
    void buildsTheAggregatedAdminSummary() {
        when(repository.countUsers()).thenReturn(7);
        when(repository.countAllAttempts()).thenReturn(31);
        when(repository.attemptsByStatus()).thenReturn(Map.of("SCORED", 25, "FAILED", 6));
        when(repository.averageScoreByLanguage()).thenReturn(Map.of("ES", 68.2, "EN", 74.9));

        AdminDashboardSummaryResponse summary = service.adminSummary();

        assertThat(summary.usersTotal()).isEqualTo(7);
        assertThat(summary.attemptsTotal()).isEqualTo(31);
        assertThat(summary.attemptsByStatus()).containsEntry("SCORED", 25);
        assertThat(summary.avgScoreByLanguage()).containsEntry("EN", 74.9);
    }
}
