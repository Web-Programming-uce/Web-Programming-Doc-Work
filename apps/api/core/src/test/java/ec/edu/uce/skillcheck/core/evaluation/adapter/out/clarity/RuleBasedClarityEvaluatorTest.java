package ec.edu.uce.skillcheck.core.evaluation.adapter.out.clarity;

import static org.assertj.core.api.Assertions.assertThat;

import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.ScoreCalculator;
import org.junit.jupiter.api.Test;

class RuleBasedClarityEvaluatorTest {

    private final RuleBasedClarityEvaluator evaluator = new RuleBasedClarityEvaluator();

    @Test
    void rewardsMainIdeaExampleAndClosing() {
        String transcript = "Hoy quiero explicar por que practicar cada dia mejora mucho la forma en "
                + "que hablamos en publico. Por ejemplo, una vez grabe mi voz durante una semana. "
                + "En resumen, la practica constante marca la diferencia.";

        ClarityResult result = evaluator.evaluate(transcript);

        assertThat(result.mainIdea()).isEqualTo(1.0);
        assertThat(result.example()).isEqualTo(1.0);
        assertThat(result.closing()).isEqualTo(1.0);
        assertThat(ScoreCalculator.clarityScore(result)).isEqualTo(100);
        assertThat(result.evidence())
                .extracting(ClarityResult.Evidence::criterion)
                .containsExactlyInAnyOrder("mainIdea", "example", "closing");
    }

    @Test
    void givesSeventyFiveWhenTheClosingIsMissing() {
        String transcript = "Hoy quiero explicar por que practicar cada dia mejora mucho la forma en "
                + "que hablamos en publico. Por ejemplo, una vez grabe mi voz durante una semana.";

        ClarityResult result = evaluator.evaluate(transcript);

        assertThat(result.mainIdea()).isEqualTo(1.0);
        assertThat(result.example()).isEqualTo(1.0);
        assertThat(result.closing()).isZero();
        assertThat(ScoreCalculator.clarityScore(result)).isEqualTo(75);
    }

    @Test
    void scoresZeroForShortAnswersWithoutMarkers() {
        ClarityResult result = evaluator.evaluate("Hola, soy estudiante.");

        assertThat(result.mainIdea()).isZero();
        assertThat(result.example()).isZero();
        assertThat(result.closing()).isZero();
        assertThat(ScoreCalculator.clarityScore(result)).isZero();
    }

    @Test
    void acceptsTheEnglishClosingMarkerInTheLastSentence() {
        String transcript = "I want to explain why daily practice improves public speaking for every "
                + "student in this class. For example, I recorded myself for a week. So practice matters.";

        ClarityResult result = evaluator.evaluate(transcript);

        assertThat(result.example()).isEqualTo(1.0);
        assertThat(result.closing()).isEqualTo(1.0);
    }
}
