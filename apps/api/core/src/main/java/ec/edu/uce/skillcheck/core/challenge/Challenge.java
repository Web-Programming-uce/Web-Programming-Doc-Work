package ec.edu.uce.skillcheck.core.challenge;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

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

    protected Challenge() {
        // Required by JPA.
    }

    public Challenge(String id, String title, String description, String language, Integer durationSeconds) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.language = language;
        this.durationSeconds = durationSeconds;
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
}
