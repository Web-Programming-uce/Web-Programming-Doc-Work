package ec.edu.uce.skillcheck.core.attempt.domain;

/**
 * Lifecycle of an attempt.
 *
 * <p>The evaluation engine moves an attempt through
 * {@code UPLOADED -> PROCESSING -> SCORED | REVIEW_REQUIRED | FAILED}.</p>
 */
public enum AttemptStatus {
    CREATED,
    UPLOADED,
    PROCESSING,
    SCORED,
    REVIEW_REQUIRED,
    FAILED
}
