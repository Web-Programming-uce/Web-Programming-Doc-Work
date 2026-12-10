package ec.edu.uce.skillcheck.core.evaluation.application;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TipSelectorTest {

    private final TipSelector selector = new TipSelector();

    @Test
    void picksTheWeakestComponent() {
        assertThat(selector.select("ES", 30, 90, 90)).contains("60-90 segundos");
        assertThat(selector.select("ES", 90, 20, 90)).contains("muletillas");
        assertThat(selector.select("ES", 90, 90, 10)).contains("idea principal");
    }

    @Test
    void returnsEnglishTipsForEnglishAttempts() {
        assertThat(selector.select("EN", 30, 90, 90)).contains("60 and 90 seconds");
        assertThat(selector.select("EN", 90, 20, 90)).contains("filler words");
        assertThat(selector.select("EN", 90, 90, 10)).contains("main idea");
    }
}
