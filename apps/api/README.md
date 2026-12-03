# SkillCheck API

The Java 21 and Spring Boot Maven reactor includes the Core service and reactive Spring Cloud Gateway. Verify both from the repository root with `mvn -B -f apps/api/pom.xml verify`.

| Module | Responsibility |
| --- | --- |
| [Core](core/README.md) | Layered catalog API, process identity and PostgreSQL persistence with Flyway |
| `gateway/` | WebFlux routing of `/api/v1/**`, exact-origin CORS and Actuator health |

Run `node scripts/demo.mjs backend` to start Gateway, Nginx, both Core replicas and PostgreSQL. The gateway listens locally on `http://127.0.0.1:8081`. Both Java Dockerfiles build with `apps/api` as the context. See the [infrastructure runbook](../../infra/README.md) for configuration and deployment.
