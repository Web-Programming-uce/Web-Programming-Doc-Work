package ec.edu.uce.skillcheck.core.error;

/** English practice requires the demo Premium entitlement. */
public class PremiumPracticeRequiredException extends RuntimeException {

    public PremiumPracticeRequiredException() {
        super("English practice requires the demo Premium entitlement.");
    }
}
