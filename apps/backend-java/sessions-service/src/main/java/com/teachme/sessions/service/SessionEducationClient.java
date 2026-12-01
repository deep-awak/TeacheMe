package com.teachme.sessions.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
public class SessionEducationClient {
    private final RestClient restClient;
    private final String internalServiceToken;

    public SessionEducationClient(
            @Value("${teachme.education-service-url}") String educationServiceUrl,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        restClient = RestClient.builder().baseUrl(educationServiceUrl).requestFactory(factory).build();
        this.internalServiceToken = internalServiceToken;
    }

    public List<SchoolClass> classes() {
        Map<String, List<SchoolClass>> response = restClient.get().uri("/api/classes").retrieve()
                .body(new ParameterizedTypeReference<>() { });
        return response == null ? List.of() : response.getOrDefault("classes", List.of());
    }

    public StudentProfile profile(UUID userId) {
        return restClient.get().uri("/internal/profiles/{userId}", userId)
                .header("X-Internal-Service-Token", internalServiceToken).retrieve().body(StudentProfile.class);
    }

    public List<StudentProfile> classProfiles(String classId) {
        List<StudentProfile> response = restClient.get().uri("/internal/classes/{classId}/profiles", classId)
                .header("X-Internal-Service-Token", internalServiceToken).retrieve()
                .body(new ParameterizedTypeReference<>() { });
        return response == null ? List.of() : response;
    }

    public record SchoolClass(String id, String nom, String niveau) { }
    public record StudentProfile(UUID userId, String classId) { }
}