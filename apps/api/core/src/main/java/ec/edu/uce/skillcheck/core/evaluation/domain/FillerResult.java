package ec.edu.uce.skillcheck.core.evaluation.domain;

import java.util.List;

/**
 * Result of filler detection over a transcript.
 */
public record FillerResult(List<ConfirmedWord> confirmed, int wordCount) {

    public FillerResult {
        confirmed = List.copyOf(confirmed);
    }

    public record ConfirmedWord(String word, int count) {
    }

    public int confirmedTotal() {
        return confirmed.stream().mapToInt(ConfirmedWord::count).sum();
    }

    public double per100Words() {
        return 100.0 * confirmedTotal() / Math.max(1, wordCount);
    }
}
