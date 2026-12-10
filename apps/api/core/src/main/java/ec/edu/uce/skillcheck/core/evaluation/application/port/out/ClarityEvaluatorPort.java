package ec.edu.uce.skillcheck.core.evaluation.application.port.out;

import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;

/**
 * Scores main idea, example and closing from a transcript.
 */
public interface ClarityEvaluatorPort {

    ClarityResult evaluate(String transcript);
}
