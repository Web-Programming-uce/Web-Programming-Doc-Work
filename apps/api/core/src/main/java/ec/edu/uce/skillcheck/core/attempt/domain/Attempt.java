package ec.edu.uce.skillcheck.core.attempt.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * One attempt of a challenge by one user.
 *
 * <p>The row is created before the audio exists, so the front end can retry the upload with the
 * same identifier. Audio bytes live outside PostgreSQL; only {@code audioObjectKey} is stored.</p>
 */
@Entity
@Table(name = "attempts")
public class Attempt {

    @Id
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, length = 64)
    private String userId;

    @Column(name = "challenge_id", nullable = false, length = 64)
    private String challengeId;

    @Column(name = "language", nullable = false, length = 2)
    private String language;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AttemptStatus status;

    @Column(name = "idempotency_key", nullable = false)
    private UUID idempotencyKey;

    @Column(name = "audio_object_key", length = 255)
    private String audioObjectKey;

    @Column(name = "duration_ms")
    private Integer durationMs;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected Attempt() {
        // Required by JPA.
    }

    public Attempt(
            String userId,
            String challengeId,
            String language,
            UUID idempotencyKey,
            Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.challengeId = challengeId;
        this.language = language;
        this.status = AttemptStatus.CREATED;
        this.idempotencyKey = idempotencyKey;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
        this.expiresAt = expiresAt;
    }

    /**
     * Records a successful upload. Only a {@code CREATED} attempt accepts audio.
     */
    public void audioUploaded(String objectKey, int durationMs, Instant expiresAt) {
        this.audioObjectKey = objectKey;
        this.durationMs = durationMs;
        this.expiresAt = expiresAt;
        this.status = AttemptStatus.UPLOADED;
        this.updatedAt = Instant.now();
    }

    /**
     * Moves the attempt to a new status. Used by the evaluation engine and the retention job.
     */
    public void changeStatus(AttemptStatus newStatus) {
        this.status = newStatus;
        this.updatedAt = Instant.now();
    }

    /**
     * Forgets the audio location after the retention period. The attempt and its score remain.
     */
    public void detachAudio() {
        this.audioObjectKey = null;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getUserId() {
        return userId;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public String getLanguage() {
        return language;
    }

    public AttemptStatus getStatus() {
        return status;
    }

    public UUID getIdempotencyKey() {
        return idempotencyKey;
    }

    public String getAudioObjectKey() {
        return audioObjectKey;
    }

    public Integer getDurationMs() {
        return durationMs;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
