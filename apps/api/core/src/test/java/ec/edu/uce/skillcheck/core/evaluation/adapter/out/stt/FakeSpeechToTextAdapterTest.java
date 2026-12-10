package ec.edu.uce.skillcheck.core.evaluation.adapter.out.stt;

import static org.assertj.core.api.Assertions.assertThat;

import ec.edu.uce.skillcheck.core.evaluation.application.port.out.SpeechToTextPort;
import org.junit.jupiter.api.Test;

class FakeSpeechToTextAdapterTest {

    private final FakeSpeechToTextAdapter adapter = new FakeSpeechToTextAdapter();

    @Test
    void isDeterministicForTheSameAttempt() {
        SpeechToTextPort.SpeechToTextResult first = adapter.transcribe("attempts/user-1/a.webm", "ES");
        SpeechToTextPort.SpeechToTextResult second = adapter.transcribe("attempts/user-1/a.webm", "ES");

        assertThat(first).isEqualTo(second);
        assertThat(first.method()).isEqualTo("fake");
        assertThat(first.confidence()).isEqualTo(0.92);
        assertThat(first.wordCount()).isGreaterThanOrEqualTo(20);
    }

    @Test
    void returnsEnglishTranscriptsForEnglishAttempts() {
        SpeechToTextPort.SpeechToTextResult result = adapter.transcribe("attempts/user-1/b.webm", "EN");

        assertThat(result.transcript()).matches("(?s)^(I think|My experience).*");
        assertThat(result.wordCount()).isGreaterThanOrEqualTo(20);
    }
}
