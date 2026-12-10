package ec.edu.uce.skillcheck.gateway;

import java.util.UUID;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Correlates one request across gateway, load balancer and Core.
 *
 * <p>An incoming {@code X-Request-Id} is reused only when it is a canonical UUID; any other value
 * (missing, malformed, oversized) is replaced by a new random UUID, so clients cannot inject
 * arbitrary text into downstream logs. The value is forwarded upstream and returned to the client.
 * The filter never reads or logs request bodies or tokens.</p>
 *
 * <p>It runs first among gateway filters, so responses produced by later filters (for example a
 * rate-limit {@code 429}) also carry the identifier.</p>
 */
@Component
class RequestIdFilter implements GlobalFilter, Ordered {
    static final String HEADER = "X-Request-Id";
    static final int ORDER = Ordered.HIGHEST_PRECEDENCE;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String requestId = validOrNew(exchange.getRequest().getHeaders().getFirst(HEADER));
        exchange.getResponse().getHeaders().set(HEADER, requestId);
        ServerWebExchange mutated = exchange.mutate()
                .request(request -> request.headers(headers -> headers.set(HEADER, requestId)))
                .build();
        return chain.filter(mutated);
    }

    @Override
    public int getOrder() {
        return ORDER;
    }

    static String validOrNew(String candidate) {
        if (candidate != null && candidate.length() == 36) {
            try {
                UUID parsed = UUID.fromString(candidate);
                if (parsed.toString().equalsIgnoreCase(candidate)) {
                    return candidate;
                }
            } catch (IllegalArgumentException ignored) {
                // Fall through and generate a new identifier.
            }
        }
        return UUID.randomUUID().toString();
    }
}
