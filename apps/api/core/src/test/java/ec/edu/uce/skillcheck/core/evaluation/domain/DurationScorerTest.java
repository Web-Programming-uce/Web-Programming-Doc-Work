package ec.edu.uce.skillcheck.core.evaluation.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class DurationScorerTest {

    @Test
    void givesFullScoreInsideTheSixtyToNinetySecondWindow() {
        assertThat(DurationScorer.score(60_000)).isEqualTo(100);
        assertThat(DurationScorer.score(75_000)).isEqualTo(100);
        assertThat(DurationScorer.score(90_000)).isEqualTo(100);
    }

    @Test
    void penalisesTwoPointsPerSecondOutsideTheWindow() {
        assertThat(DurationScorer.score(50_000)).isEqualTo(80);
        assertThat(DurationScorer.score(100_000)).isEqualTo(80);
        assertThat(DurationScorer.score(59_000)).isEqualTo(98);
        assertThat(DurationScorer.score(91_000)).isEqualTo(98);
    }

    @Test
    void neverGoesBelowZero() {
        assertThat(DurationScorer.score(160_000)).isEqualTo(0);
        assertThat(DurationScorer.score(1_000)).isEqualTo(0);
    }
}
