package ec.edu.uce.skillcheck.core.user;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Body accepted by {@code PUT /api/v1/me/preferences}.
 */
public record UserPreferencesRequest(
        @NotBlank(message = "must not be blank")
        @Pattern(regexp = "ES|EN", message = "must be ES or EN")
        String preferredLanguage,

        @Min(value = 1, message = "must be at least 1 day")
        @Max(value = 30, message = "must be at most 30 days")
        int audioRetentionDays,

        boolean weeklyReportOptIn) {
}
