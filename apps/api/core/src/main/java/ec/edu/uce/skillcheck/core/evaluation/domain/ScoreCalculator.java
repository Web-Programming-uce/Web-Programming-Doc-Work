package ec.edu.uce.skillcheck.core.evaluation.domain;

/**
 * Clarity component: {@code C = 100 * (0.40 * mainIdea + 0.35 * example + 0.25 * closing)}.
 */
public final class ScoreCalculator {

    private static final double MAIN_IDEA_WEIGHT = 0.40;
    private static final double EXAMPLE_WEIGHT = 0.35;
    private static final double CLOSING_WEIGHT = 0.25;

    private ScoreCalculator() {
    }

    public static int clarityScore(ClarityResult clarity) {
        double value = 100.0 * (MAIN_IDEA_WEIGHT * clarity.mainIdea()
                + EXAMPLE_WEIGHT * clarity.example()
                + CLOSING_WEIGHT * clarity.closing());
        return (int) Math.round(clamp(value, 0.0, 100.0));
    }

    /**
     * Weighted total rounded half-up and clamped to the 0-100 scale.
     */
    public static int total(double durationScore, double fillerScore, double clarityScore) {
        double total = 0.30 * durationScore + 0.40 * fillerScore + 0.30 * clarityScore;
        long rounded = Math.round(clamp(total, 0.0, 100.0));
        return (int) Math.min(100L, Math.max(0L, rounded));
    }

    private static double clamp(double value, double minimum, double maximum) {
        return Math.min(maximum, Math.max(minimum, value));
    }
}
