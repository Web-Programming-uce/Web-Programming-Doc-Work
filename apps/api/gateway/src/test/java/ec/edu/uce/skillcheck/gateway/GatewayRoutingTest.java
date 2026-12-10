package ec.edu.uce.skillcheck.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GatewayRoutingTest {
    private static final String REQUEST_ID = "X-Request-Id";
    private static final HttpServer UPSTREAM = startUpstream();

    @LocalServerPort
    private int port;

    private WebTestClient client;

    @DynamicPropertySource
    static void configureUpstream(DynamicPropertyRegistry registry) {
        registry.add("GATEWAY_UPSTREAM_URL", () -> "http://127.0.0.1:" + UPSTREAM.getAddress().getPort());
    }

    @BeforeEach
    void setUp() {
        client = WebTestClient.bindToServer().baseUrl("http://127.0.0.1:" + port).build();
    }

    @AfterAll
    static void stopUpstream() {
        UPSTREAM.stop(0);
    }

    @Test
    void preservesPathAndQuery() {
        client.get().uri("/api/v1/challenges?language=ES")
                .exchange().expectStatus().isOk()
                .expectBody(String.class).isEqualTo("/api/v1/challenges?language=ES");
        client.get().uri("/api/v1/instance")
                .exchange().expectStatus().isOk()
                .expectBody(String.class).isEqualTo("/api/v1/instance");
        client.get().uri("/outside")
                .exchange().expectStatus().isNotFound();
    }

    @Test
    void answersHealthLocally() {
        client.get().uri("/actuator/health").exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.status").isEqualTo("UP");
    }

    @Test
    void permitsConfiguredCapacitorPreflightWithoutCredentials() {
        client.options().uri("/api/v1/challenges")
                .header(HttpHeaders.ORIGIN, "https://localhost")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .exchange().expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://localhost")
                .expectHeader().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS);
    }

    @Test
    void rejectsUnlistedOrigin() {
        client.options().uri("/api/v1/challenges")
                .header(HttpHeaders.ORIGIN, "https://unlisted.example")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .exchange().expectStatus().isForbidden()
                .expectHeader().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN);
    }

    @Test
    void permitsPostPreflightWithAuthorizationAndIdempotencyKey() {
        client.options().uri("/api/v1/attempts")
                .header(HttpHeaders.ORIGIN, "http://127.0.0.1:8080")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization,idempotency-key,content-type")
                .exchange().expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://127.0.0.1:8080")
                .expectHeader().value(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, methods ->
                        assertThat(methods).contains("POST").contains("PUT").contains("DELETE"))
                .expectHeader().value(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, headers ->
                        assertThat(headers.toLowerCase())
                                .contains("authorization").contains("idempotency-key").contains("content-type"))
                .expectHeader().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS);
    }

    @Test
    void exposesRequestIdAndLocationToAllowedOrigins() {
        client.get().uri("/api/v1/challenges")
                .header(HttpHeaders.ORIGIN, "https://localhost")
                .exchange().expectStatus().isOk()
                .expectHeader().value(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, exposed ->
                        assertThat(exposed).contains("X-Request-Id").contains("Location"));
    }

    @Test
    void rejectsUnlistedOriginForPost() {
        client.options().uri("/api/v1/attempts")
                .header(HttpHeaders.ORIGIN, "https://unlisted.example")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .exchange().expectStatus().isForbidden()
                .expectHeader().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN);
    }

    @Test
    void generatesRequestIdWhenMissingAndForwardsIt() {
        var result = client.get().uri("/api/v1/request-id")
                .exchange().expectStatus().isOk()
                .expectBody(String.class).returnResult();
        String responseId = result.getResponseHeaders().getFirst(REQUEST_ID);
        assertThat(UUID.fromString(responseId).toString()).isEqualTo(responseId);
        assertThat(result.getResponseBody()).isEqualTo(responseId);
    }

    @Test
    void echoesValidRequestId() {
        String id = "3f2b8c1e-6a4d-4f7a-9b2e-1c5d7e9f0a12";
        client.get().uri("/api/v1/request-id").header(REQUEST_ID, id)
                .exchange().expectStatus().isOk()
                .expectHeader().valueEquals(REQUEST_ID, id)
                .expectBody(String.class).isEqualTo(id);
    }

    @Test
    void replacesInvalidRequestId() {
        var result = client.get().uri("/api/v1/request-id").header(REQUEST_ID, "not-a-uuid")
                .exchange().expectStatus().isOk()
                .expectBody(String.class).returnResult();
        String responseId = result.getResponseHeaders().getFirst(REQUEST_ID);
        assertThat(responseId).isNotEqualTo("not-a-uuid");
        assertThat(UUID.fromString(responseId).toString()).isEqualTo(responseId);
        assertThat(result.getResponseBody()).isEqualTo(responseId);
    }

    private static HttpServer startUpstream() {
        try {
            HttpServer upstream = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            upstream.createContext("/api/v1/request-id", exchange -> {
                String received = String.valueOf(exchange.getRequestHeaders().getFirst(REQUEST_ID));
                byte[] body = received.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "text/plain");
                exchange.sendResponseHeaders(200, body.length);
                try (var response = exchange.getResponseBody()) {
                    response.write(body);
                }
            });
            upstream.createContext("/api/v1/", exchange -> {
                byte[] body = exchange.getRequestURI().toASCIIString().getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "text/plain");
                exchange.sendResponseHeaders(200, body.length);
                try (var response = exchange.getResponseBody()) {
                    response.write(body);
                }
            });
            upstream.start();
            return upstream;
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
