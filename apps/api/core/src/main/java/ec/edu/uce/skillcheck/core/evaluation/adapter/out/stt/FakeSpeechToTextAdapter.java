package ec.edu.uce.skillcheck.core.evaluation.adapter.out.stt;

import ec.edu.uce.skillcheck.core.evaluation.application.port.out.SpeechToTextPort;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/**
 * Deterministic stand-in for a paid speech-to-text provider.
 *
 * <p>The transcript is derived from the attempt language and a stable hash of the audio object key,
 * so reprocessing the same attempt always yields the same result. An OpenAI adapter is deliberately
 * not implemented in Sprint 3.</p>
 */
@Component
public class FakeSpeechToTextAdapter implements SpeechToTextPort {

    private static final double CONFIDENCE = 0.92;

    private static final List<String> SPANISH = List.of(
            "En mi opinion la tecnologia es una herramienta muy util para aprender cada dia y "
                    + "tambien para trabajar en equipo con otras personas que tienen ideas diferentes.",
            "Mi experiencia demuestra que practicar todos los dias mejora la claridad al hablar y "
                    + "permite explicar ideas complejas con ejemplos sencillos para cualquier publico.");

    private static final List<String> ENGLISH = List.of(
            "I think technology is a very useful tool to learn every day and also to work in a team "
                    + "with people who have different ideas and experiences to share.",
            "My experience shows that practising every day improves clarity when speaking and helps "
                    + "explain complex ideas with simple examples for any audience in the room.");

    @Override
    public SpeechToTextResult transcribe(String audioObjectKey, String language) {
        boolean spanish = language == null || "ES".equalsIgnoreCase(language);
        List<String> fixtures = spanish ? SPANISH : ENGLISH;
        int index = Math.floorMod(String.valueOf(audioObjectKey).hashCode(), fixtures.size());
        String transcript = fixtures.get(index);
        return new SpeechToTextResult(transcript, CONFIDENCE, countWords(transcript), "fake");
    }

    private static int countWords(String transcript) {
        String trimmed = transcript.trim();
        if (trimmed.isEmpty()) {
            return 0;
        }
        return trimmed.split("\\s+").length;
    }

    /**
     * Kept for symmetry with locale-aware providers.
     */
    static String normalizeLanguage(String language) {
        return language == null ? "ES" : language.toUpperCase(Locale.ROOT);
    }
}
