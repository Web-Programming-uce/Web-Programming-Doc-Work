package ec.edu.uce.skillcheck.core.evaluation.adapter.out.persistence;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.AttemptSnapshot;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.EvaluationRepository;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;
import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.SpeechRank;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * JDBC adapter of the evaluation engine.
 *
 * <p>It reads and updates the {@code attempts} table owned by the attempt module without importing
 * its domain classes, and writes the {@code scores} table of {@code V6}.</p>
 */
@Repository
public class JdbcEvaluationRepository implements EvaluationRepository {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public JdbcEvaluationRepository(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public Optional<AttemptSnapshot> claim(UUID attemptId, Instant staleProcessingBefore) {
        return jdbcTemplate.query(
                """
                UPDATE attempts SET status = 'PROCESSING', updated_at = clock_timestamp()
                WHERE id = ?
                  AND (status = 'UPLOADED' OR (status = 'PROCESSING' AND updated_at < ?))
                RETURNING id, user_id, language, audio_object_key, duration_ms, updated_at
                """,
                (rs, rowNumber) -> new AttemptSnapshot(
                        rs.getObject("id", UUID.class),
                        rs.getString("user_id"),
                        rs.getString("language"),
                        rs.getString("audio_object_key"),
                        rs.getObject("duration_ms", Integer.class),
                        rs.getTimestamp("updated_at").toInstant()),
                attemptId, Timestamp.from(staleProcessingBefore)).stream().findFirst();
    }

    @Override
    public List<UUID> findRecoverable(Instant uploadedBefore, Instant processingBefore, int limit) {
        return jdbcTemplate.query(
                """
                SELECT id FROM attempts
                WHERE (status = 'UPLOADED' AND updated_at < ?)
                   OR (status = 'PROCESSING' AND updated_at < ?)
                ORDER BY updated_at, id LIMIT ?
                """,
                (rs, rowNumber) -> rs.getObject("id", UUID.class),
                Timestamp.from(uploadedBefore), Timestamp.from(processingBefore), limit);
    }

    @Override
    public boolean finish(AttemptSnapshot attempt, AttemptStatus status) {
        return jdbcTemplate.update(
                """
                UPDATE attempts SET status = ?, updated_at = clock_timestamp()
                WHERE id = ? AND status = 'PROCESSING' AND updated_at = ?
                """,
                status.name(), attempt.id(), Timestamp.from(attempt.leasedAt())) == 1;
    }

    @Override
    @Transactional
    public boolean finishScore(AttemptSnapshot attempt, ScoreRecord score) {
        if (!finish(attempt, AttemptStatus.SCORED)) {
            return false;
        }
        saveScore(score);
        return true;
    }

    @Override
    public Optional<ScoreRecord> findScore(UUID attemptId) {
        return jdbcTemplate.query(
                """
                SELECT attempt_id, total, rank, duration_score, filler_score, clarity_score,
                       word_count, fillers_per_100, transcript, tip, stt_method, llm_method,
                       prompt_version, rubric_version, fillers_confirmed_json, clarity_json, created_at
                FROM scores
                WHERE attempt_id = ?
                """,
                (rs, rowNumber) -> new ScoreRecord(
                        rs.getObject("attempt_id", UUID.class),
                        rs.getInt("total"),
                        SpeechRank.valueOf(rs.getString("rank")),
                        rs.getInt("duration_score"),
                        rs.getInt("filler_score"),
                        rs.getInt("clarity_score"),
                        rs.getInt("word_count"),
                        rs.getDouble("fillers_per_100"),
                        rs.getString("transcript"),
                        rs.getString("tip"),
                        rs.getString("stt_method"),
                        rs.getString("llm_method"),
                        rs.getString("prompt_version"),
                        rs.getString("rubric_version"),
                        fromJson(rs.getString("fillers_confirmed_json"), new TypeReference<List<FillerResult.ConfirmedWord>>() {}),
                        fromJson(rs.getString("clarity_json"), new TypeReference<ClarityResult>() {}),
                        rs.getTimestamp("created_at").toInstant()),
                attemptId).stream().findFirst();
    }

    private void saveScore(ScoreRecord score) {
        jdbcTemplate.update(
                """
                INSERT INTO scores (
                    attempt_id, total, rank, duration_score, filler_score, clarity_score,
                    word_count, fillers_per_100, transcript, tip, stt_method, llm_method,
                    prompt_version, rubric_version, fillers_confirmed_json, clarity_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (attempt_id) DO NOTHING
                """,
                score.attemptId(),
                score.total(),
                score.rank().name(),
                score.durationScore(),
                score.fillerScore(),
                score.clarityScore(),
                score.wordCount(),
                BigDecimal.valueOf(score.fillersPer100()),
                score.transcript(),
                score.tip(),
                score.sttMethod(),
                score.llmMethod(),
                score.promptVersion(),
                score.rubricVersion(),
                toJson(score.fillersConfirmed()),
                toJson(score.clarity()),
                Timestamp.from(score.createdAt()));
    }

    private <T> T fromJson(String value, TypeReference<T> type) {
        try {
            return objectMapper.readValue(value, type);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("The persisted score details could not be read.", ex);
        }
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("The score details could not be serialized.", ex);
        }
    }
}
