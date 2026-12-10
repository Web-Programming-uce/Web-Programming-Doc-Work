package ec.edu.uce.skillcheck.core.user;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Current-user endpoints. The subject comes from the validated JWT, never from the request body.
 */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    private final UserService userService;

    public MeController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public MeResponse me(JwtAuthenticationToken authentication) {
        return userService.getMe(
                authentication.getToken().getSubject(),
                authentication.getToken().getClaimAsString("email"),
                displayName(authentication),
                roles(authentication));
    }

    @PutMapping("/preferences")
    public MeResponse updatePreferences(
            JwtAuthenticationToken authentication,
            @Valid @RequestBody UserPreferencesRequest request) {
        return userService.updatePreferences(
                authentication.getToken().getSubject(),
                authentication.getToken().getClaimAsString("email"),
                displayName(authentication),
                roles(authentication),
                request);
    }

    private static String displayName(JwtAuthenticationToken authentication) {
        var token = authentication.getToken();
        String name = token.getClaimAsString("name");
        if (name != null && !name.isBlank()) {
            return name;
        }
        String username = token.getClaimAsString("preferred_username");
        return (username == null || username.isBlank()) ? token.getSubject() : username;
    }

    private static List<String> roles(JwtAuthenticationToken authentication) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring("ROLE_".length()))
                .sorted()
                .toList();
    }
}
