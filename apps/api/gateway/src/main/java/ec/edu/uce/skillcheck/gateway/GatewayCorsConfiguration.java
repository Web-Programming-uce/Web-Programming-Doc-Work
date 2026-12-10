package ec.edu.uce.skillcheck.gateway;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

@Configuration(proxyBeanMethods = false)
class GatewayCorsConfiguration {
    @Bean
    CorsWebFilter gatewayCors(@Value("${skillcheck.gateway.allowed-origins}") String configuredOrigins) {
        List<String> origins = Arrays.stream(configuredOrigins.split(","))
                .map(String::strip)
                .filter(origin -> !origin.isEmpty())
                .map(GatewayCorsConfiguration::validateOrigin)
                .toList();

        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(origins);
        cors.setAllowedMethods(List.of("GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE"));
        cors.setAllowedHeaders(List.of("Accept", "Content-Type", "Authorization", "Idempotency-Key"));
        cors.setExposedHeaders(List.of(RequestIdFilter.HEADER, "Location"));
        // Bearer tokens travel in the Authorization header; cookies are never accepted.
        cors.setAllowCredentials(false);
        cors.setMaxAge(600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", cors);
        return new CorsWebFilter(source);
    }

    private static String validateOrigin(String origin) {
        URI uri = URI.create(origin);
        if (!List.of("http", "https", "tauri").contains(uri.getScheme())
                || uri.getHost() == null || uri.getRawUserInfo() != null
                || !uri.getRawPath().isEmpty() || uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new IllegalArgumentException("Gateway CORS entries must be exact HTTP, HTTPS or Tauri origins");
        }
        return origin;
    }
}
