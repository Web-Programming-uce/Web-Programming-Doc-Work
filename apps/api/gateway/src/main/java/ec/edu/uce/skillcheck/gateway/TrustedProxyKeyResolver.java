package ec.edu.uce.skillcheck.gateway;

import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.support.ipresolver.XForwardedRemoteAddressResolver;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Rate-limit key = client IP, without letting clients choose it.
 *
 * <p>{@code X-Forwarded-For} is trusted only when the TCP peer is one of the configured internal
 * proxies (the web Nginx). Then the last entry, which that Nginx appends from the real peer, is the
 * client. For any other peer, such as a direct call to the DEV gateway port, the TCP peer address is
 * the key and the header is ignored, so a forged header cannot skip the limit.</p>
 *
 * <p>Proxy host names are resolved off the request path every {@value #REFRESH_SECONDS} seconds
 * (container IPs can change on restart). If resolution fails, no proxy is trusted.</p>
 */
class TrustedProxyKeyResolver implements KeyResolver, DisposableBean {
    static final long REFRESH_SECONDS = 10;

    private static final XForwardedRemoteAddressResolver LAST_HOP =
            XForwardedRemoteAddressResolver.maxTrustedIndex(1);

    private final List<String> proxyHosts;
    private final ScheduledExecutorService refresher;
    private volatile Set<InetAddress> trustedProxies = Set.of();

    TrustedProxyKeyResolver(String configuredProxies) {
        this.proxyHosts = Arrays.stream(configuredProxies.split(","))
                .map(String::strip)
                .filter(host -> !host.isEmpty())
                .toList();
        refresh();
        this.refresher = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "trusted-proxy-refresh");
            thread.setDaemon(true);
            return thread;
        });
        refresher.scheduleWithFixedDelay(this::refresh, REFRESH_SECONDS, REFRESH_SECONDS, TimeUnit.SECONDS);
    }

    @Override
    public Mono<String> resolve(ServerWebExchange exchange) {
        InetSocketAddress peer = exchange.getRequest().getRemoteAddress();
        if (peer == null || peer.getAddress() == null) {
            return Mono.empty();
        }
        InetSocketAddress client = trustedProxies.contains(peer.getAddress())
                ? LAST_HOP.resolve(exchange)
                : peer;
        return Mono.just(client.getAddress() != null ? client.getAddress().getHostAddress() : client.getHostString());
    }

    /** Re-resolves the proxy host names; keeps none on failure (fail closed). */
    final void refresh() {
        Set<InetAddress> resolved = new HashSet<>();
        for (String host : proxyHosts) {
            try {
                resolved.addAll(Arrays.asList(InetAddress.getAllByName(host)));
            } catch (UnknownHostException unresolved) {
                // Not resolvable (for example outside Compose): do not trust this entry.
            }
        }
        trustedProxies = Set.copyOf(resolved);
    }

    Set<InetAddress> trustedProxies() {
        return trustedProxies;
    }

    @Override
    public void destroy() {
        refresher.shutdownNow();
    }
}
