package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;
import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.SpeechRank;
import java.util.List;

/** API projection of persisted results, with scores and methodology unchanged. */
public record ScoreResponse(
        int total,
        SpeechRank rank,
        Duration duration,
        Fillers fillers,
        Clarity clarity,
        String transcript,
        String tip,
        Methodology methodology) {

    static ScoreResponse from(ScoreRecord score, Integer durationMs) {
        ClarityResult clarity = score.clarity();
        return new ScoreResponse(
                score.total(),
                score.rank(),
                new Duration(score.durationScore(), durationMs == null ? null : durationMs / 1000.0),
                new Fillers(score.fillerScore(), score.fillersPer100(), score.wordCount(), score.fillersConfirmed()),
                new Clarity(score.clarityScore(), clarity.mainIdea(), clarity.example(),
                        clarity.closing(), clarity.evidence()),
                score.transcript(),
                score.tip(),
                new Methodology(score.sttMethod(), score.llmMethod(), score.promptVersion(), score.rubricVersion()));
    }

    public record Duration(int score, Double seconds) {
    }

    public record Fillers(int score, double per100Words, int wordCount, List<FillerResult.ConfirmedWord> confirmed) {
    }

    public record Clarity(int score, double mainIdea, double example, double closing, List<ClarityResult.Evidence> evidence) {
    }

    public record Methodology(String stt, String llm, String promptVersion, String rubricVersion) {
    }
}
