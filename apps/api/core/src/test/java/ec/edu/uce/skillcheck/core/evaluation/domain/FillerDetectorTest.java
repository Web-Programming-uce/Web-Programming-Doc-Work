package ec.edu.uce.skillcheck.core.evaluation.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FillerDetectorTest {

    private final FillerDetector detector = new FillerDetector();

    @Test
    void detectsSpanishFillersIncludingConditionalOnes() {
        FillerResult result = detector.detect("Este, bueno, eh, o sea, digamos.");

        assertThat(result.confirmed())
                .extracting(FillerResult.ConfirmedWord::word)
                .containsExactlyInAnyOrder("este", "bueno", "eh", "o sea", "digamos");
        assertThat(result.confirmedTotal()).isEqualTo(5);
        assertThat(result.wordCount()).isEqualTo(6);
    }

    @Test
    void doesNotCountEsteInsideAProjectPhrase() {
        assertThat(detector.detect("este proyecto es interesante").confirmedTotal()).isZero();
    }

    @Test
    void countsBuenoAtTheStartOfASentence() {
        assertThat(detector.detect("Bueno, vamos a empezar la presentacion").confirmed())
                .extracting(FillerResult.ConfirmedWord::word)
                .containsExactly("bueno");
    }

    @Test
    void normalisesAccentsForMultiWordFillers() {
        FillerResult result = detector.detect("C\u00f3mo decirlo, eh, y seguimos.");

        assertThat(result.confirmed())
                .extracting(FillerResult.ConfirmedWord::word)
                .containsExactlyInAnyOrder("como decirlo", "eh");
    }

    @Test
    void detectsEnglishFillersButNotLikeAsAVerb() {
        FillerResult result = detector.detect("Um, I mean, it was, like, weird, you know.");

        assertThat(result.confirmed())
                .extracting(FillerResult.ConfirmedWord::word)
                .containsExactlyInAnyOrder("um", "i mean", "like", "you know");
        assertThat(result.confirmedTotal()).isEqualTo(4);
        assertThat(result.wordCount()).isEqualTo(9);

        assertThat(detector.detect("I like it a lot").confirmedTotal()).isZero();
    }

    @Test
    void handlesEmptyTranscripts() {
        assertThat(detector.detect(null).wordCount()).isZero();
        assertThat(detector.detect("  ").confirmed()).isEmpty();
    }
}
