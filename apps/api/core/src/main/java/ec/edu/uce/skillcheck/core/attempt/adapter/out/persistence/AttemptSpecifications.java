package ec.edu.uce.skillcheck.core.attempt.adapter.out.persistence;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/**
 * Filters of the attempt history endpoint. The owner filter is always applied.
 */
final class AttemptSpecifications {

    private AttemptSpecifications() {
    }

    static Specification<Attempt> ownedBy(
            String userId, String challengeId, String language, AttemptStatus status) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(root.get("userId"), userId));
            if (challengeId != null && !challengeId.isBlank()) {
                predicates.add(builder.equal(root.get("challengeId"), challengeId));
            }
            if (language != null && !language.isBlank()) {
                predicates.add(builder.equal(root.get("language"), language));
            }
            if (status != null) {
                predicates.add(builder.equal(root.get("status"), status));
            }
            return builder.and(predicates.toArray(new Predicate[0]));
        };
    }
}
