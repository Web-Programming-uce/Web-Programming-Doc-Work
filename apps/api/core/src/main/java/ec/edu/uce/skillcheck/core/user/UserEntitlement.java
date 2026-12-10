package ec.edu.uce.skillcheck.core.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Entitlement of a Keycloak subject. The row is created on first access with the FREE plan.
 */
@Entity
@Table(name = "user_entitlements")
public class UserEntitlement {

    @Id
    @Column(name = "user_id", nullable = false, length = 64)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "plan", nullable = false, length = 20)
    private Plan plan;

    @Column(name = "granted_at", nullable = false)
    private Instant grantedAt;

    protected UserEntitlement() {
        // Required by JPA.
    }

    public UserEntitlement(String userId) {
        this.userId = userId;
        this.plan = Plan.FREE;
        this.grantedAt = Instant.now();
    }

    public void changePlan(Plan newPlan) {
        this.plan = newPlan;
        this.grantedAt = Instant.now();
    }

    public String getUserId() {
        return userId;
    }

    public Plan getPlan() {
        return plan;
    }

    public Instant getGrantedAt() {
        return grantedAt;
    }
}
