package ec.edu.uce.skillcheck.core.attempt.application;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;

/** The owned attempt and its persisted score, when available. */
public record AttemptDetail(Attempt attempt, ScoreRecord score) {
}
