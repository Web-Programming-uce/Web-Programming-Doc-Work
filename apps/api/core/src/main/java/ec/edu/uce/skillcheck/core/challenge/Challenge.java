package ec.edu.uce.skillcheck.core.challenge;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Oral challenge stored in the PostgreSQL {@code challenges} table.
 */
@Entity
@Table(name = "challenges")
public class Challenge {

    @Id
    @Column(name = "id", nullable = false, length = 64)
    private String id;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "language", nullable = false, length = 8)
    private String language;

    @Column(name = "duration_seconds", nullable = false)
    private Integer durationSeconds;

    @Enumerated(EnumType.STRING)
    @Column(name = "difficulty", nullable = false, length = 10)
    private Difficulty difficulty;

    @Enumerated(EnumType.STRING)
    @Column(name = "objective", nullable = false, length = 20)
    private Objective objective;

    @Column(name = "active", nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Challenge() {
        // Required by JPA.
    }

    public Challenge(String id, String title, String description, String language, Integer durationSeconds) {
        this(id, title, description, language, durationSeconds, Difficulty.EASY, Objective.PRESENTATION, true);
    }

    public Challenge(
            String id,
            String title,
            String description,
            String language,
            Integer durationSeconds,
            Difficulty difficulty,
            Objective objective,
            boolean active) {
        Instant now = Instant.now();
        this.id = id;
        this.title = title;
        this.description = description;
        this.language = language;
        this.durationSeconds = durationSeconds;
        this.difficulty = difficulty;
        this.objective = objective;
        this.active = active;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /**
     * Applies an administrative update. The identifier never changes.
     */
    public void update(
            String title,
            String description,
            String language,
            Integer durationSeconds,
            Difficulty difficulty,
            Objective objective) {
        this.title = title;
        this.description = description;
        this.language = language;
        this.durationSeconds = durationSeconds;
        this.difficulty = difficulty;
        this.objective = objective;
        this.updatedAt = Instant.now();
    }

    /**
     * Logical delete: the row is kept so historical attempts keep their challenge.
     */
    public void deactivate() {
        this.active = false;
        this.updatedAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getLanguage() {
        return language;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public Difficulty getDifficulty() {
        return difficulty;
    }

    public Objective getObjective() {
        return objective;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
