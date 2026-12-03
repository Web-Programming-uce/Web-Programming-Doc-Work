package ec.edu.uce.skillcheck.core.challenge;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChallengeRepository extends JpaRepository<Challenge, String> {

    List<Challenge> findAllByOrderByIdAsc();
}
