package ec.edu.uce.skillcheck.core.evaluation.domain;

/**
 * Filler component of the 30/40/30 rule.
 *
 * <p>{@code per100 = 100 * confirmed / max(1, wordCount)} and
 * {@code F = max(0, 100 - 12 * per100)}.</p>
 */
public final class FillerScorer {

    private FillerScorer() {
    }

    public static double per100Words(int confirmed, int wordCount) {
        return 100.0 * confirmed / Math.max(1, wordCount);
    }

    public static int score(int confirmed, int wordCount) {
        double per100 = per100Words(confirmed, wordCount);
        return (int) Math.round(Math.max(0.0, 100.0 - 12.0 * per100));
    }
}
