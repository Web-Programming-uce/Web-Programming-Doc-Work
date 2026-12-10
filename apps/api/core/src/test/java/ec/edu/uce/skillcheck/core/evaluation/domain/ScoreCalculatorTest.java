package ec.edu.uce.skillcheck.core.evaluation.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class ScoreCalculatorTest {

    @Test
    void clarityUsesTheFortyThirtyFiveTwentyFiveWeights() {
        ClarityResult clarity = new ClarityResult(1.0, 1.0, 0.0, List.of());

        assertThat(ScoreCalculator.clarityScore(clarity)).isEqualTo(75);
    }

    @Test
    void totalOfOneHundredFortyAndSeventyFiveIsSixtyNineGold() {
        int total = ScoreCalculator.total(100, 40, 75);

        assertThat(total).isEqualTo(69);
        assertThat(RankMapper.rankFor(total)).isEqualTo(SpeechRank.GOLD);
    }

    @Test
    void roundsHalfUpAtTheRankBoundary() {
        int justBelow = ScoreCalculator.total(100, 100, 14.99);
        int half = ScoreCalculator.total(100, 100, 15.0);

        assertThat(justBelow).isEqualTo(74);
        assertThat(half).isEqualTo(75);
        assertThat(RankMapper.rankFor(justBelow)).isEqualTo(SpeechRank.GOLD);
        assertThat(RankMapper.rankFor(half)).isEqualTo(SpeechRank.PLATINUM);
    }

    @Test
    void clampsToTheZeroToOneHundredScale() {
        assertThat(ScoreCalculator.total(100, 100, 100)).isEqualTo(100);
        assertThat(ScoreCalculator.total(0, 0, 0)).isZero();
        assertThat(ScoreCalculator.total(-10, -10, -10)).isZero();
    }
}
