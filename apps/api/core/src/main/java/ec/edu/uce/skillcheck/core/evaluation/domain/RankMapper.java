package ec.edu.uce.skillcheck.core.evaluation.domain;

/**
 * Maps a clamped total to its rank band.
 */
public final class RankMapper {

    private RankMapper() {
    }

    public static SpeechRank rankFor(int total) {
        int clamped = Math.min(100, Math.max(0, total));
        for (SpeechRank rank : SpeechRank.values()) {
            if (rank.contains(clamped)) {
                return rank;
            }
        }
        throw new IllegalStateException("No rank for total " + total);
    }
}
