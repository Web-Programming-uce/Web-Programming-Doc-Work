package ec.edu.uce.skillcheck.core.evaluation.application;

import org.springframework.stereotype.Component;

/**
 * Chooses one actionable tip for the weakest scoring component.
 */
@Component
public class TipSelector {

    private static final String ES_DURATION =
            "Ajusta tu respuesta a 60-90 segundos: practica con un cronometro y cierra la idea a tiempo.";
    private static final String ES_FILLERS =
            "Reduce las muletillas: haz una pausa breve en lugar de decir \"eh\" o \"este\".";
    private static final String ES_CLARITY =
            "Ordena tu respuesta: idea principal, un ejemplo concreto y una conclusion breve.";
    private static final String EN_DURATION =
            "Keep your answer between 60 and 90 seconds: practise with a timer and close the idea in time.";
    private static final String EN_FILLERS =
            "Reduce filler words: take a short pause instead of saying \"um\" or \"you know\".";
    private static final String EN_CLARITY =
            "Structure your answer: main idea, one concrete example and a short closing.";

    public String select(String language, int durationScore, int fillerScore, int clarityScore) {
        String weakest = "duration";
        int minimum = durationScore;
        if (fillerScore < minimum) {
            weakest = "fillers";
            minimum = fillerScore;
        }
        if (clarityScore < minimum) {
            weakest = "clarity";
        }

        boolean spanish = language == null || "ES".equalsIgnoreCase(language);
        return switch (weakest) {
            case "fillers" -> spanish ? ES_FILLERS : EN_FILLERS;
            case "clarity" -> spanish ? ES_CLARITY : EN_CLARITY;
            default -> spanish ? ES_DURATION : EN_DURATION;
        };
    }
}
