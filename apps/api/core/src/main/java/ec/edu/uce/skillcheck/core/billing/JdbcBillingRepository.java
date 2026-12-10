package ec.edu.uce.skillcheck.core.billing;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * JDBC adapter of {@link BillingRepository}.
 */
@Repository
public class JdbcBillingRepository implements BillingRepository {

    private final JdbcTemplate jdbcTemplate;

    public JdbcBillingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean recordEvent(String eventId, String type) {
        int inserted = jdbcTemplate.update(
                """
                INSERT INTO processed_events (event_id, type)
                VALUES (?, ?)
                ON CONFLICT (event_id) DO NOTHING
                """,
                eventId,
                type);
        return inserted > 0;
    }

    @Override
    public void upgradeToDemoPremium(String userId) {
        jdbcTemplate.update(
                """
                INSERT INTO user_entitlements (user_id, plan, granted_at)
                VALUES (?, 'DEMO_PREMIUM', now())
                ON CONFLICT (user_id) DO UPDATE
                    SET plan = 'DEMO_PREMIUM', granted_at = now()
                """,
                userId);
    }
}
