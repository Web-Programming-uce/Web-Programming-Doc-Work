package ec.edu.uce.skillcheck.core.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Per-user preferences. Defaults: Spanish, seven days of audio retention, weekly report off.
 */
@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    public static final String DEFAULT_LANGUAGE = "ES";
    public static final int DEFAULT_AUDIO_RETENTION_DAYS = 7;

    @Id
    @Column(name = "user_id", nullable = false, length = 64)
    private String userId;

    @Column(name = "preferred_language", nullable = false, length = 2)
    private String preferredLanguage;

    @Column(name = "audio_retention_days", nullable = false)
    private int audioRetentionDays;

    @Column(name = "weekly_report_opt_in", nullable = false)
    private boolean weeklyReportOptIn;

    protected UserPreferences() {
        // Required by JPA.
    }

    public UserPreferences(String userId) {
        this.userId = userId;
        this.preferredLanguage = DEFAULT_LANGUAGE;
        this.audioRetentionDays = DEFAULT_AUDIO_RETENTION_DAYS;
        this.weeklyReportOptIn = false;
    }

    public void update(String preferredLanguage, int audioRetentionDays, boolean weeklyReportOptIn) {
        this.preferredLanguage = preferredLanguage;
        this.audioRetentionDays = audioRetentionDays;
        this.weeklyReportOptIn = weeklyReportOptIn;
    }

    public String getUserId() {
        return userId;
    }

    public String getPreferredLanguage() {
        return preferredLanguage;
    }

    public int getAudioRetentionDays() {
        return audioRetentionDays;
    }

    public boolean isWeeklyReportOptIn() {
        return weeklyReportOptIn;
    }
}
