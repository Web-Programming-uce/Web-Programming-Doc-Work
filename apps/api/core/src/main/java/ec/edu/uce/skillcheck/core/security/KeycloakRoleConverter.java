package ec.edu.uce.skillcheck.core.security;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Maps the Keycloak {@code realm_access.roles} claim to Spring Security authorities.
 *
 * <p>Only {@code USER} and {@code ADMIN} are mapped; unknown realm roles are ignored so the
 * application never grants an unexpected authority.</p>
 */
public class KeycloakRoleConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        if (realmAccess == null || !(realmAccess.get("roles") instanceof List<?> roles)) {
            return List.of();
        }

        return roles.stream()
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .map(KeycloakRoleConverter::toAuthority)
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    private static GrantedAuthority toAuthority(String role) {
        return switch (role) {
            case "USER" -> new SimpleGrantedAuthority("ROLE_USER");
            case "ADMIN" -> new SimpleGrantedAuthority("ROLE_ADMIN");
            default -> null;
        };
    }
}
