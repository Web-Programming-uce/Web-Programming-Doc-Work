package ec.edu.uce.skillcheck.core.evaluation.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FillerScorerTest {

    @Test
    void sixFillersInOneHundredTwentyWordsScoresForty() {
        assertThat(FillerScorer.per100Words(6, 120)).isEqualTo(5.0);
        assertThat(FillerScorer.score(6, 120)).isEqualTo(40);
    }

    @Test
    void noFillersScoresOneHundred() {
        assertThat(FillerScorer.score(0, 120)).isEqualTo(100);
    }

    @Test
    void neverGoesBelowZeroAndUsesOneWordAsTheMinimum() {
        assertThat(FillerScorer.score(100, 100)).isZero();
        assertThat(FillerScorer.score(1, 0)).isZero();
    }
}
