package ec.edu.uce.skillcheck.core.evaluation.domain;

import java.util.List;

/**
 * Clarity criteria scored as 0, 0.5 or 1, plus the evidence used for each one.
 */
public record ClarityResult(
        double mainIdea,
        double example,
        double closing,
        List<Evidence> evidence) {

    public ClarityResult {
        evidence = List.copyOf(evidence);
    }

    public record Evidence(String criterion, String span) {
    }
}
