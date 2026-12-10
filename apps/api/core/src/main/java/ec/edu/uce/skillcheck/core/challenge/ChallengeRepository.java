package ec.edu.uce.skillcheck.core.challenge;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ChallengeRepository extends JpaRepository<Challenge, String>, JpaSpecificationExecutor<Challenge> {

    @Modifying
    @Query(value = """
            INSERT INTO challenges (id, title, description, language, duration_seconds, difficulty, objective)
            VALUES (:id, :title, :description, :language, :durationSeconds, :difficulty, :objective)
            ON CONFLICT (id) DO NOTHING
            """, nativeQuery = true)
    int insertIfAbsent(String id, String title, String description, String language, int durationSeconds,
            String difficulty, String objective);

    List<Challenge> findAllByOrderByIdAsc();

    List<Challenge> findAllByActiveTrueAndLanguageOrderByIdAsc(String language);
}
