package ec.edu.uce.skillcheck.core.evaluation.adapter.out.clarity;

import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ClarityEvaluatorPort;
import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Deterministic, offline clarity evaluator.
 *
 * <ul>
 *   <li>Main idea: at least 15 words.</li>
 *   <li>Example: marker {@code por ejemplo|una vez|for example|when I}.</li>
 *   <li>Closing: marker in the last sentence {@code en resumen|para terminar|in conclusion|so}.</li>
 * </ul>
 */
@Component
public class RuleBasedClarityEvaluator implements ClarityEvaluatorPort {

    private static final int MAIN_IDEA_WORDS = 15;
    private static final Pattern EXAMPLE = Pattern.compile(
            "\\b(?:por ejemplo|una vez|for example|when i)\\b");
    private static final Pattern CLOSING = Pattern.compile(
            "\\b(?:en resumen|para terminar|in conclusion|so)\\b");
    private static final Pattern LAST_SENTENCE = Pattern.compile("([^.!?]+)[.!?]?\\s*$");

    @Override
    public ClarityResult evaluate(String transcript) {
        if (transcript == null || transcript.isBlank()) {
            return new ClarityResult(0.0, 0.0, 0.0, List.of());
        }

        String folded = fold(transcript);
        List<ClarityResult.Evidence> evidence = new ArrayList<>();

        String[] words = transcript.trim().split("\\s+");
        double mainIdea = words.length >= MAIN_IDEA_WORDS ? 1.0 : 0.0;
        if (mainIdea > 0) {
            String span = String.join(" ", List.of(words).subList(0, MAIN_IDEA_WORDS));
            evidence.add(new ClarityResult.Evidence("mainIdea", span));
        }

        double example = 0.0;
        Matcher exampleMatcher = EXAMPLE.matcher(folded);
        if (exampleMatcher.find()) {
            example = 1.0;
            evidence.add(new ClarityResult.Evidence(
                    "example", transcript.substring(exampleMatcher.start(), exampleMatcher.end())));
        }

        double closing = 0.0;
        Matcher lastSentence = LAST_SENTENCE.matcher(folded);
        if (lastSentence.find()) {
            Matcher closingMatcher = CLOSING.matcher(lastSentence.group());
            if (closingMatcher.find()) {
                closing = 1.0;
                int start = lastSentence.start() + closingMatcher.start();
                int end = lastSentence.start() + closingMatcher.end();
                evidence.add(new ClarityResult.Evidence("closing", transcript.substring(start, end)));
            }
        }

        return new ClarityResult(mainIdea, example, closing, evidence);
    }

    /**
     * Lower-cases and removes accents without changing the length.
     */
    private static String fold(String value) {
        return ec.edu.uce.skillcheck.core.evaluation.domain.FillerDetector.fold(value);
    }
}
