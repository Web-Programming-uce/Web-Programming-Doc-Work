package ec.edu.uce.skillcheck.core.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.tags.Tag;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI metadata of the SkillCheck API.
 */
@Configuration
public class OpenApiConfig {

    public static final String BEARER_AUTH = "bearerAuth";

    @Bean
    public OpenAPI skillCheckOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("SkillCheck API")
                        .version("v1")
                        .description("""
                                Oral-challenge platform for students and job seekers.

                                Authentication uses a Keycloak bearer token whose `sub` is the user
                                identifier and whose `aud` contains `skillcheck-api`. Roles come from
                                `realm_access.roles` (`USER`, `ADMIN`). Audio bytes and transcripts
                                are private to their owner.
                                """))
                .components(new Components().addSecuritySchemes(
                        BEARER_AUTH,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH))
                .tags(List.of(
                        new Tag().name("Challenges").description("Public catalog and admin CRUD."),
                        new Tag().name("Attempts").description("Attempt creation, audio upload and history."),
                        new Tag().name("Evaluation").description("30/40/30 scoring and ranks."),
                        new Tag().name("Current user").description("Profile and preferences."),
                        new Tag().name("Dashboard").description("Personal and administrative aggregates."),
                        new Tag().name("Billing").description("Signed test-mode billing webhook."),
                        new Tag().name("Realtime").description("Attempt status WebSocket channel."),
                        new Tag().name("Operations").description("Replica identity and health.")));
    }
}
