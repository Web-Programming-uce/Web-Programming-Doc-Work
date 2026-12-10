package ec.edu.uce.skillcheck.core.attempt.adapter.out.persistence;

import ec.edu.uce.skillcheck.core.attempt.application.port.out.AttemptPersistencePort;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

/**
 * PostgreSQL adapter of {@link AttemptPersistencePort}.
 */
@Repository
public class AttemptPersistenceAdapter implements AttemptPersistencePort {

    private final AttemptJpaRepository repository;

    public AttemptPersistenceAdapter(AttemptJpaRepository repository) {
        this.repository = repository;
    }

    @Override
    public Attempt save(Attempt attempt) {
        return repository.save(attempt);
    }

    @Override
    public Optional<Attempt> findById(UUID id) {
        return repository.findById(id);
    }

    @Override
    public Optional<Attempt> findOwnedForUpdate(String userId, UUID id) {
        return repository.findByUserIdAndId(userId, id);
    }

    @Override
    public Optional<Attempt> findForUpdate(UUID id) {
        return repository.findForUpdate(id);
    }

    @Override
    public Optional<Attempt> findByUserIdAndIdempotencyKey(String userId, UUID idempotencyKey) {
        return repository.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
    }

    @Override
    public Page<Attempt> findByUserId(
            String userId,
            String challengeId,
            String language,
            AttemptStatus status,
            Pageable pageable) {
        return repository.findAll(
                AttemptSpecifications.ownedBy(userId, challengeId, language, status), pageable);
    }

    @Override
    public List<Attempt> findWithExpiredAudio(Instant now) {
        return repository.findAllByAudioObjectKeyIsNotNullAndExpiresAtBeforeAndStatusInOrderByIdAsc(
                now, List.of(AttemptStatus.SCORED, AttemptStatus.REVIEW_REQUIRED, AttemptStatus.FAILED));
    }
}
