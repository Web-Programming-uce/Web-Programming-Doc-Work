package ec.edu.uce.skillcheck.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.reactive.socket.WebSocketMessage;
import org.springframework.web.reactive.socket.client.ReactorNettyWebSocketClient;
import reactor.core.publisher.Mono;
import reactor.netty.DisposableServer;
import reactor.netty.http.server.HttpServer;

/**
 * The /ws/** route upgrades the connection, keeps the browser Origin unchanged (Core validates it)
 * and is not closed by the 10 s HTTP response timeout of the REST route.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GatewayWebSocketTest {
    private static final AtomicReference<String> UPSTREAM_ORIGIN = new AtomicReference<>();
    private static final DisposableServer UPSTREAM = HttpServer.create()
            .host("127.0.0.1").port(0)
            .handle((request, response) -> {
                UPSTREAM_ORIGIN.set(request.requestHeaders().get(HttpHeaders.ORIGIN));
                return response.sendWebsocket((in, out) ->
                        out.sendString(in.receive().asString().map(text -> "echo:" + text)));
            })
            .bindNow();

    @LocalServerPort
    private int port;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("GATEWAY_WS_UPSTREAM_URL", () -> "ws://127.0.0.1:" + UPSTREAM.port());
    }

    @AfterAll
    static void stopUpstream() {
        UPSTREAM.disposeNow();
    }

    @Test
    void forwardsWebSocketAndSurvivesIdleLongerThanResponseTimeout() {
        List<String> received = new CopyOnWriteArrayList<>();
        HttpHeaders headers = new HttpHeaders();
        headers.setOrigin("https://localhost");

        new ReactorNettyWebSocketClient().execute(
                URI.create("ws://127.0.0.1:" + port + "/ws/attempts"), headers, session -> {
                    Mono<Void> first = session.send(Mono.just(session.textMessage("one")));
                    Mono<Void> second = Mono.delay(Duration.ofSeconds(12))
                            .then(session.send(Mono.just(session.textMessage("two"))));
                    Mono<Void> receive = session.receive()
                            .map(WebSocketMessage::getPayloadAsText)
                            .doOnNext(received::add)
                            .take(2)
                            .then();
                    return Mono.when(first.then(second), receive);
                })
                .block(Duration.ofSeconds(30));

        assertThat(received).containsExactly("echo:one", "echo:two");
        assertThat(UPSTREAM_ORIGIN.get()).isEqualTo("https://localhost");
    }
}
