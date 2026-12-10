package ec.edu.uce.skillcheck.core.dashboard;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * JDBC aggregate queries. The user summary always filters by {@code user_id}; the admin summary
 * reads only aggregated counters.
 */
@Repository
public class JdbcDashboardRepository implements DashboardRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcDashboardRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public int countAttempts(String userId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM attempts WHERE user_id = ?", Integer.class, userId);
        return count == null ? 0 : count;
    }

    @Override
    public int countAttemptsSince(String userId, Instant since) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM attempts WHERE user_id = ? AND created_at >= ?",
                Integer.class, userId, java.sql.Timestamp.from(since));
        return count == null ? 0 : count;
    }

    @Override
    public Double averageScore(String userId) {
        return jdbcTemplate.queryForObject(
                """
                SELECT avg(s.total)
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                WHERE a.user_id = ?
                """,
                Double.class,
                userId);
    }

    @Override
    public Integer bestScore(String userId) {
        return jdbcTemplate.queryForObject(
                """
                SELECT max(s.total)
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                WHERE a.user_id = ?
                """,
                Integer.class,
                userId);
    }

    @Override
    public String latestRank(String userId) {
        List<String> ranks = jdbcTemplate.query(
                """
                SELECT s.rank
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                WHERE a.user_id = ?
                ORDER BY s.created_at DESC
                LIMIT 1
                """,
                (resultSet, rowNumber) -> resultSet.getString("rank"),
                userId);
        return ranks.isEmpty() ? null : ranks.get(0);
    }

    @Override
    public List<ScoreByDay> scoreByDay(String userId) {
        return jdbcTemplate.query(
                """
                SELECT to_char(date_trunc('day', s.created_at), 'YYYY-MM-DD') AS day,
                       avg(s.total) AS average
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                WHERE a.user_id = ? AND s.created_at >= now() - interval '7 days'
                GROUP BY 1
                ORDER BY 1
                """,
                (resultSet, rowNumber) -> new ScoreByDay(
                        resultSet.getString("day"), resultSet.getDouble("average")),
                userId);
    }

    @Override
    public List<FillersByLanguage> fillersPer100ByLanguage(String userId) {
        return jdbcTemplate.query(
                """
                SELECT a.language AS language, avg(s.fillers_per_100) AS average
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                WHERE a.user_id = ?
                GROUP BY a.language
                ORDER BY a.language
                """,
                (resultSet, rowNumber) -> new FillersByLanguage(
                        resultSet.getString("language"), resultSet.getDouble("average")),
                userId);
    }

    @Override
    public int countUsers() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(DISTINCT user_id) FROM attempts", Integer.class);
        return count == null ? 0 : count;
    }

    @Override
    public int countAllAttempts() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM attempts", Integer.class);
        return count == null ? 0 : count;
    }

    @Override
    public Map<String, Integer> attemptsByStatus() {
        Map<String, Integer> result = new LinkedHashMap<>();
        jdbcTemplate.query(
                "SELECT status, count(*) AS total FROM attempts GROUP BY status ORDER BY status",
                (org.springframework.jdbc.core.RowCallbackHandler) resultSet ->
                        result.put(resultSet.getString("status"), resultSet.getInt("total")));
        return result;
    }

    @Override
    public Map<String, Double> averageScoreByLanguage() {
        Map<String, Double> result = new LinkedHashMap<>();
        jdbcTemplate.query(
                """
                SELECT a.language AS language, avg(s.total) AS average
                FROM scores s
                JOIN attempts a ON a.id = s.attempt_id
                GROUP BY a.language
                ORDER BY a.language
                """,
                (org.springframework.jdbc.core.RowCallbackHandler) resultSet ->
                        result.put(resultSet.getString("language"), resultSet.getDouble("average")));
        return result;
    }
}
