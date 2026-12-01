package com.teachme.sessions.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

@Component
public class SessionIdentityClient {
    private final RestClient restClient;
    private final String internalServiceToken;

    public SessionIdentityClient(
            @Value("${teachme.auth-service-url}") String authServiceUrl,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        restClient = RestClient.builder().baseUrl(authServiceUrl).requestFactory(factory).build();
        this.internalServiceToken = internalServiceToken;
    }

    public Authorization authorization(UUID userId) {
        Authorization response = restClient.get().uri("/internal/users/{id}/authorization", userId)
                .header("X-Internal-Service-Token", internalServiceToken).retrieve().body(Authorization.class);
        if (response == null) throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Le service Auth n’a pas répondu.");
        return response;
    }

    public List<UserSummary> summaries(List<UUID> userIds) {
        if (userIds.isEmpty()) return List.of();
        String[] userIdParameters = userIds.stream().map(UUID::toString).toArray(String[]::new);
        List<UserSummary> response = restClient.get()
                .uri(uri -> uri.path("/internal/users/summaries").queryParam("ids", (Object[]) userIdParameters).build())
                .header("X-Internal-Service-Token", internalServiceToken).retrieve()
                .body(new ParameterizedTypeReference<>() { });
        return response == null ? List.of() : response;
    }

    public record Authorization(UUID userId, String role, String status) { }
    public record UserSummary(UUID userId, String nomComplet, String identifiant, String role, String status) { }
}