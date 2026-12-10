package ec.edu.uce.skillcheck.core.challenge;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

/**
 * JPA specifications for the public challenge search endpoint.
 */
public final class ChallengeSpecifications {

    private ChallengeSpecifications() {
    }

    public static Specification<Challenge> search(
            String q, String language, Difficulty difficulty, Objective objective) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (q != null && !q.isBlank()) {
                String pattern = "%" + escapeLike(q.trim().toLowerCase(Locale.ROOT)) + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("title")), pattern, '\\'),
                        builder.like(builder.lower(root.get("description")), pattern, '\\')));
            }
            if (language != null && !language.isBlank()) {
                predicates.add(builder.equal(root.get("language"), language));
            }
            if (difficulty != null) {
                predicates.add(builder.equal(root.get("difficulty"), difficulty));
            }
            if (objective != null) {
                predicates.add(builder.equal(root.get("objective"), objective));
            }

            return builder.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * Escapes the LIKE wildcards so user input is matched literally.
     */
    static String escapeLike(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
