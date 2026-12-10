package ec.edu.uce.skillcheck.core.evaluation.domain;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Detects Spanish and English filler words.
 *
 * <p>Comparison ignores case and accents; the returned words keep the normalised form so the UI can
 * group them. Multi-word fillers are matched as a sequence and their tokens are not counted again.</p>
 */
public final class FillerDetector {

    private static final Pattern WORD = Pattern.compile("\\p{L}+");

    private static final Set<String> ES_ALWAYS = Set.of("eh", "em", "mmm", "digamos");
    private static final Set<String> EN_ALWAYS = Set.of("um", "uh", "er");
    private static final List<String> ES_PHRASES = List.of("o sea", "como decirlo");
    private static final List<String> EN_PHRASES = List.of("you know", "i mean");
    private static final Set<Character> PAUSES = Set.of(',', ';', '\u2014', '\u2013');
    private static final Set<Character> SENTENCE_ENDS = Set.of('.', '!', '?', '\n', ';');

    public FillerResult detect(String transcript) {
        if (transcript == null || transcript.isBlank()) {
            return new FillerResult(List.of(), 0);
        }

        String folded = fold(transcript);
        List<Token> tokens = tokenize(folded);
        boolean spanish = isSpanish(tokens);
        Set<String> always = spanish ? ES_ALWAYS : EN_ALWAYS;
        List<String> phrases = spanish ? ES_PHRASES : EN_PHRASES;

        boolean[] consumed = new boolean[tokens.size()];
        Map<String, Integer> counts = new LinkedHashMap<>();

        for (String phrase : phrases) {
            List<String> parts = List.of(phrase.split(" "));
            for (int i = 0; i + parts.size() <= tokens.size(); i++) {
                if (matches(tokens, i, parts, consumed)) {
                    for (int j = 0; j < parts.size(); j++) {
                        consumed[i + j] = true;
                    }
                    counts.merge(phrase, 1, Integer::sum);
                }
            }
        }

        for (int i = 0; i < tokens.size(); i++) {
            if (consumed[i]) {
                continue;
            }
            Token token = tokens.get(i);
            if (always.contains(token.word())) {
                counts.merge(token.word(), 1, Integer::sum);
                continue;
            }
            if (spanish && "este".equals(token.word()) && followedByPause(folded, token)) {
                counts.merge(token.word(), 1, Integer::sum);
            } else if (spanish && ("bueno".equals(token.word()) || "pues".equals(token.word()))
                    && (atSentenceStart(folded, token) || followedByPause(folded, token))) {
                counts.merge(token.word(), 1, Integer::sum);
            } else if (!spanish && "like".equals(token.word()) && followedByPause(folded, token)) {
                counts.merge(token.word(), 1, Integer::sum);
            }
        }

        List<FillerResult.ConfirmedWord> confirmed = counts.entrySet().stream()
                .map(entry -> new FillerResult.ConfirmedWord(entry.getKey(), entry.getValue()))
                .toList();
        return new FillerResult(confirmed, tokens.size());
    }

    private static boolean matches(List<Token> tokens, int start, List<String> parts, boolean[] consumed) {
        for (int j = 0; j < parts.size(); j++) {
            if (consumed[start + j] || !tokens.get(start + j).word().equals(parts.get(j))) {
                return false;
            }
        }
        return true;
    }

    /**
     * Spanish is assumed unless the transcript only contains English filler vocabulary. The
     * language of the attempt is authoritative in the service; this heuristic keeps the detector
     * usable on its own.
     */
    private static boolean isSpanish(List<Token> tokens) {
        for (Token token : tokens) {
            if (EN_ALWAYS.contains(token.word())
                    || "you".equals(token.word())
                    || "mean".equals(token.word())) {
                return false;
            }
        }
        return true;
    }

    private static boolean followedByPause(String text, Token token) {
        int index = token.end();
        while (index < text.length() && Character.isWhitespace(text.charAt(index))) {
            index++;
        }
        return index < text.length() && PAUSES.contains(text.charAt(index));
    }

    private static boolean atSentenceStart(String text, Token token) {
        int index = token.start() - 1;
        while (index >= 0 && Character.isWhitespace(text.charAt(index))) {
            index--;
        }
        return index < 0 || SENTENCE_ENDS.contains(text.charAt(index));
    }

    private static List<Token> tokenize(String text) {
        List<Token> tokens = new ArrayList<>();
        Matcher matcher = WORD.matcher(text);
        while (matcher.find()) {
            tokens.add(new Token(matcher.group(), matcher.start(), matcher.end()));
        }
        return tokens;
    }

    /**
     * Lower-cases and removes accents without changing the length, so offsets stay valid.
     */
    public static String fold(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        StringBuilder folded = new StringBuilder(lower.length());
        for (int i = 0; i < lower.length(); i++) {
            String normalized = Normalizer.normalize(
                    String.valueOf(lower.charAt(i)), Normalizer.Form.NFD);
            folded.append(normalized.isEmpty() ? lower.charAt(i) : normalized.charAt(0));
        }
        return folded.toString();
    }

    private record Token(String word, int start, int end) {
    }
}
