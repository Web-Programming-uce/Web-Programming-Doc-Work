package ec.edu.uce.skillcheck.core.evaluation.domain;

/**
 * Rank bands of the SkillCheck scale.
 */
public enum SpeechRank {
    IRON(0, 19),
    BRONZE(20, 39),
    SILVER(40, 59),
    GOLD(60, 74),
    PLATINUM(75, 89),
    DIAMOND(90, 100);

    private final int minimum;
    private final int maximum;

    SpeechRank(int minimum, int maximum) {
        this.minimum = minimum;
        this.maximum = maximum;
    }

    public boolean contains(int total) {
        return total >= minimum && total <= maximum;
    }

    public int minimum() {
        return minimum;
    }

    public int maximum() {
        return maximum;
    }
}
