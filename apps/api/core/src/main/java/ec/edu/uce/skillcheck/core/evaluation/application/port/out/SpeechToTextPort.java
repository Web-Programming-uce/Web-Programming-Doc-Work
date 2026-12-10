package ec.edu.uce.skillcheck.core.evaluation.application.port.out;

/**
 * Speech-to-text provider. Implementations may call a remote API, but Sprint 3 only ships the
 * deterministic fake ({@code STT_PROVIDER=fake}, USD 0 budget).
 */
public interface SpeechToTextPort {

    SpeechToTextResult transcribe(String audioObjectKey, String language);

    /**
     * Provider output. {@code wordCount} counts spoken words in the transcript.
     */
    record SpeechToTextResult(String transcript, double confidence, int wordCount, String method) {
    }
}
