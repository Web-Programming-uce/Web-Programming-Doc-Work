package ec.edu.uce.skillcheck.core.evaluation.domain;

/**
 * Duration component of the 30/40/30 rule.
 *
 * <p>{@code outside = max(0, 60 - seconds, seconds - 90)} and
 * {@code D = max(0, 100 - 2 * outside)}.</p>
 */
public final class DurationScorer {

    private DurationScorer() {
    }

    public static int score(long durationMs) {
        double seconds = durationMs / 1000.0;
        double outside = Math.max(0.0, Math.max(60.0 - seconds, seconds - 90.0));
        return (int) Math.round(Math.max(0.0, 100.0 - 2.0 * outside));
    }
}
