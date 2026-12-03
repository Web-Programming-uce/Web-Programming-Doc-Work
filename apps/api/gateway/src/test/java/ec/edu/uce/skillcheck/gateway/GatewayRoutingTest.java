package ec.edu.uce.skillcheck.gateway;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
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

    private static HttpServer startUpstream() {
        try {
            HttpServer upstream = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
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
