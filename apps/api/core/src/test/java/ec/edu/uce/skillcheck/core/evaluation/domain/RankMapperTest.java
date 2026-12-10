package ec.edu.uce.skillcheck.core.evaluation.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class RankMapperTest {

    @Test
    void mapsEveryBandBoundary() {
        assertThat(RankMapper.rankFor(0)).isEqualTo(SpeechRank.IRON);
        assertThat(RankMapper.rankFor(19)).isEqualTo(SpeechRank.IRON);
        assertThat(RankMapper.rankFor(20)).isEqualTo(SpeechRank.BRONZE);
        assertThat(RankMapper.rankFor(39)).isEqualTo(SpeechRank.BRONZE);
        assertThat(RankMapper.rankFor(40)).isEqualTo(SpeechRank.SILVER);
        assertThat(RankMapper.rankFor(59)).isEqualTo(SpeechRank.SILVER);
        assertThat(RankMapper.rankFor(60)).isEqualTo(SpeechRank.GOLD);
        assertThat(RankMapper.rankFor(74)).isEqualTo(SpeechRank.GOLD);
        assertThat(RankMapper.rankFor(75)).isEqualTo(SpeechRank.PLATINUM);
        assertThat(RankMapper.rankFor(89)).isEqualTo(SpeechRank.PLATINUM);
        assertThat(RankMapper.rankFor(90)).isEqualTo(SpeechRank.DIAMOND);
        assertThat(RankMapper.rankFor(100)).isEqualTo(SpeechRank.DIAMOND);
    }

    @Test
    void clampsOutOfRangeInputs() {
        assertThat(RankMapper.rankFor(-5)).isEqualTo(SpeechRank.IRON);
        assertThat(RankMapper.rankFor(120)).isEqualTo(SpeechRank.DIAMOND);
    }
}
