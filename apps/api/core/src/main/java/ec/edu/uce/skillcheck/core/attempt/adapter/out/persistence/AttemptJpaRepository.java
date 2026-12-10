package ec.edu.uce.skillcheck.core.attempt.adapter.out.persistence;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface AttemptJpaRepository extends JpaRepository<Attempt, UUID>, JpaSpecificationExecutor<Attempt> {

    Optional<Attempt> findByUserIdAndIdempotencyKey(String userId, UUID idempotencyKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Attempt> findByUserIdAndId(String userId, UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Attempt a where a.id = :id")
    Optional<Attempt> findForUpdate(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Attempt> findAllByAudioObjectKeyIsNotNullAndExpiresAtBeforeAndStatusInOrderByIdAsc(
            Instant now, List<AttemptStatus> statuses);
}
