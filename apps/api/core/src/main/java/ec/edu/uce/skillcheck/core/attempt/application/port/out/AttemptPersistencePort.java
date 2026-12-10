package ec.edu.uce.skillcheck.core.attempt.application.port.out;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Output port used by the application layer to persist attempts.
 */
public interface AttemptPersistencePort {

    Attempt save(Attempt attempt);

    Optional<Attempt> findById(UUID id);

    Optional<Attempt> findOwnedForUpdate(String userId, UUID id);

    Optional<Attempt> findForUpdate(UUID id);

    Optional<Attempt> findByUserIdAndIdempotencyKey(String userId, UUID idempotencyKey);

    Page<Attempt> findByUserId(
            String userId,
            String challengeId,
            String language,
            AttemptStatus status,
            Pageable pageable);

    List<Attempt> findWithExpiredAudio(Instant now);
}
