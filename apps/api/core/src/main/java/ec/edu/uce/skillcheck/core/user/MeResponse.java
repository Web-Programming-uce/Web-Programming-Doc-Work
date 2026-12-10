package ec.edu.uce.skillcheck.core.user;

import java.util.List;

/**
 * Profile returned by {@code GET /api/v1/me}.
 */
public record MeResponse(
        String id,
        String email,
        String displayName,
        List<String> roles,
        String entitlement,
        Preferences preferences) {

    public record Preferences(
            String preferredLanguage,
            int audioRetentionDays,
            boolean weeklyReportOptIn) {
    }
}
