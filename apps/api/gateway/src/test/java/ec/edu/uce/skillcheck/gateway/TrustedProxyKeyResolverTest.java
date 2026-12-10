package ec.edu.uce.skillcheck.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.InetSocketAddress;
import org.junit.jupiter.api.Test;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;

class TrustedProxyKeyResolverTest {
    private static final String PROXY = "10.0.0.5";

    @Test
    void usesLastForwardedEntryWhenPeerIsTheTrustedProxy() {
        TrustedProxyKeyResolver resolver = new TrustedProxyKeyResolver(PROXY);
        try {
            // "6.6.6.6" was supplied by the client; Nginx appended the real peer 203.0.113.7.
            assertThat(key(resolver, PROXY, "6.6.6.6, 203.0.113.7")).isEqualTo("203.0.113.7");
            assertThat(key(resolver, PROXY, null)).isEqualTo(PROXY);
        } finally {
            resolver.destroy();
        }
    }

    @Test
    void ignoresForwardedHeaderFromDirectClients() {
        TrustedProxyKeyResolver resolver = new TrustedProxyKeyResolver(PROXY);
        try {
            assertThat(key(resolver, "198.51.100.9", "1.2.3.4")).isEqualTo("198.51.100.9");
            assertThat(key(resolver, "198.51.100.9", "1.2.3.4, 5.6.7.8")).isEqualTo("198.51.100.9");
        } finally {
            resolver.destroy();
        }
    }

    @Test
    void trustsNobodyWhenProxyNameDoesNotResolve() {
        TrustedProxyKeyResolver resolver = new TrustedProxyKeyResolver("skillcheck-proxy.invalid");
        try {
            assertThat(resolver.trustedProxies()).isEmpty();
            assertThat(key(resolver, PROXY, "1.2.3.4")).isEqualTo(PROXY);
        } finally {
            resolver.destroy();
        }
    }

    private static String key(TrustedProxyKeyResolver resolver, String peer, String forwardedFor) {
        MockServerHttpRequest.BaseBuilder<?> request = MockServerHttpRequest.get("/api/v1/challenges")
                .remoteAddress(new InetSocketAddress(peer, 40000));
        if (forwardedFor != null) {
            request.header("X-Forwarded-For", forwardedFor);
        }
        return resolver.resolve(MockServerWebExchange.from(request)).block();
    }
}
