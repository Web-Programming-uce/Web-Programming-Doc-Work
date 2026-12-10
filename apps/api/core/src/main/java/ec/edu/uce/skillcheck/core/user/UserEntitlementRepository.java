package ec.edu.uce.skillcheck.core.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserEntitlementRepository extends JpaRepository<UserEntitlement, String> {

    @Modifying
    @Query(value = "INSERT INTO user_entitlements (user_id) VALUES (:userId) "
            + "ON CONFLICT (user_id) DO NOTHING", nativeQuery = true)
    void insertDefaultsIfAbsent(@Param("userId") String userId);
}
