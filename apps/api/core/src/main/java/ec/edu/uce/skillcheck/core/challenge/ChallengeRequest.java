package ec.edu.uce.skillcheck.core.challenge;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Body accepted by the administrative challenge endpoints.
 *
 * <p>Creation requires {@code id} and its slug pattern. Updates take the identifier from the path.</p>
 */
public record ChallengeRequest(
        @Pattern(regexp = "^[a-z0-9-]{3,64}$", message = "must be a lowercase slug of 3 to 64 characters")
        String id,

        @NotBlank(message = "must not be blank")
        @Size(max = 200, message = "must be at most 200 characters")
        String title,

        @Size(max = 2000, message = "must be at most 2000 characters")
        String description,

        @NotBlank(message = "must not be blank")
        @Pattern(regexp = "ES|EN", message = "must be ES or EN")
        String language,

        @Min(value = 60, message = "must be at least 60 seconds")
        @Max(value = 90, message = "must be at most 90 seconds")
        Integer durationSeconds,

        Difficulty difficulty,

        Objective objective) {
}
