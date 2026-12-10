package ec.edu.uce.skillcheck.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.cloud.gateway.filter.ratelimit.RateLimiter;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

/**
 * Base stack and CI run without Redis: with the limiter disabled (the default) the gateway must
 * start, report UP and never open a connection to Redis.
 *
 * <p>The Redis settings point to a local socket that only counts accepted connections; any Redis
 * health check, limiter call or eager connection would increment the counter.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RateLimitDisabledTest {
    private static final AtomicInteger REDIS_CONNECTIONS = new AtomicInteger();
    private static final ServerSocket FAKE_REDIS = openCountingSocket();

    @LocalServerPort
    private int port;

    @Autowired
    private ApplicationContext context;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", () -> "127.0.0.1");
        registry.add("spring.data.redis.port", FAKE_REDIS::getLocalPort);
        registry.add("GATEWAY_UPSTREAM_URL", () -> "http://127.0.0.1:9");
    }

    @AfterAll
    static void closeFakeRedis() throws IOException {
        FAKE_REDIS.close();
    }

    @Test
    void startsUpWithoutRedisAndNeverConnectsToIt() throws InterruptedException {
        WebTestClient client = WebTestClient.bindToServer().baseUrl("http://127.0.0.1:" + port).build();

        client.get().uri("/actuator/health").exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.status").isEqualTo("UP");
        // An API request goes through every global filter; the limiter must not be among them.
        client.get().uri("/api/v1/challenges").exchange()
                .expectHeader().exists(RequestIdFilter.HEADER)
                .expectHeader().doesNotExist("X-RateLimit-Remaining");
        Thread.sleep(500);

        assertThat(context.getBeanNamesForType(RateLimitConfiguration.class)).isEmpty();
        assertThat(context.getBeanNamesForType(RateLimiter.class)).isEmpty();
        assertThat(REDIS_CONNECTIONS).hasValue(0);
    }

    private static ServerSocket openCountingSocket() {
        try {
            ServerSocket socket = new ServerSocket(0, 50, InetAddress.getLoopbackAddress());
            Thread acceptor = new Thread(() -> {
                while (!socket.isClosed()) {
                    try (Socket ignored = socket.accept()) {
                        REDIS_CONNECTIONS.incrementAndGet();
                    } catch (IOException closed) {
                        return;
                    }
                }
            }, "fake-redis-acceptor");
            acceptor.setDaemon(true);
            acceptor.start();
            return socket;
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
