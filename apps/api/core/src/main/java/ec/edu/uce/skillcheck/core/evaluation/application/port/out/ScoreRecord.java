package ec.edu.uce.skillcheck.core.evaluation.application.port.out;

import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.SpeechRank;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Complete score of an attempt, as defined by the contract {@code Score} type.
 */
public record ScoreRecord(
        UUID attemptId,
        int total,
        SpeechRank rank,
        int durationScore,
        int fillerScore,
        int clarityScore,
        int wordCount,
        double fillersPer100,
        String transcript,
        String tip,
        String sttMethod,
        String llmMethod,
        String promptVersion,
        String rubricVersion,
        List<FillerResult.ConfirmedWord> fillersConfirmed,
        ClarityResult clarity,
        Instant createdAt) {

    public ScoreRecord {
        fillersConfirmed = List.copyOf(fillersConfirmed);
    }
}
