package com.teachme.education.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.Collection;

@Component
public class AuthAuthorizationClient {
    private final RestClient restClient;
    private final String internalServiceToken;

    public AuthAuthorizationClient(
            @Value("${teachme.auth-service-url}") String authServiceUrl,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(2));
        requestFactory.setReadTimeout(Duration.ofSeconds(3));
        this.restClient = RestClient.builder()
                .baseUrl(authServiceUrl)
                .requestFactory(requestFactory)
                .build();
        this.internalServiceToken = internalServiceToken;
    }

    public Authorization currentAuthorization(UUID userId) {
        Authorization authorization = restClient.get()
                .uri("/internal/users/{userId}/authorization", userId)
                .header("X-Internal-Service-Token", internalServiceToken)
                .retrieve()
                .body(Authorization.class);
        if (authorization == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Le service Auth n’a pas répondu.");
        }
        if ("SUSPENDU".equals(authorization.status())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Ce compte est suspendu.");
        }
        return authorization;
    }

    public List<UserSummary> userSummaries(List<UUID> userIds) {
        if (userIds.isEmpty()) {
            return List.of();
        }
        List<UserSummary> result = new java.util.ArrayList<>();
        for (int start = 0; start < userIds.size(); start += 100) {
            List<UUID> batch = userIds.subList(start, Math.min(start + 100, userIds.size()));
            List<UserSummary> response = restClient.get()
                    .uri("/internal/users/summaries?ids={ids}", String.join(",", batch.stream().map(UUID::toString).toList()))
                    .header("X-Internal-Service-Token", internalServiceToken)
                    .retrieve()
                    .body(new org.springframework.core.ParameterizedTypeReference<List<UserSummary>>() {
                    });
            if (response != null) result.addAll(response);
        }
        return List.copyOf(result);
    }

    public List<UserSummary> userSummariesByIdentifiants(Collection<String> identifiants) {
        if (identifiants.isEmpty()) {
            return List.of();
        }
        return restClient.get()
                .uri("/internal/users/by-identifiants?values={values}", String.join(",", identifiants))
                .header("X-Internal-Service-Token", internalServiceToken)
                .retrieve()
                .body(new org.springframework.core.ParameterizedTypeReference<List<UserSummary>>() {
                });
    }

    public UserContact contact(UUID userId) {
        UserContact response = restClient.get().uri("/internal/users/{userId}/contact", userId)
                .header("X-Internal-Service-Token", internalServiceToken)
                .retrieve().body(UserContact.class);
        if (response == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Le service Auth n’a pas répondu.");
        }
        return response;
    }

    public List<UserContact> educators() {
        List<UserContact> response = restClient.get().uri("/internal/users/educators")
                .header("X-Internal-Service-Token", internalServiceToken)
                .retrieve().body(new org.springframework.core.ParameterizedTypeReference<List<UserContact>>() { });
        return response == null ? List.of() : response;
    }

    public record Authorization(UUID userId, String role, String status) {
    }

    public record UserSummary(UUID userId, String nomComplet, String identifiant, String role, String status) {
    }

    public record UserContact(UUID userId, String nomComplet, String email, String role, String status) {
    }
}