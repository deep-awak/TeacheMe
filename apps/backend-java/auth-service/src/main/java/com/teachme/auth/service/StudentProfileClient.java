package com.teachme.auth.service;

import com.teachme.auth.domain.StudentRegistrationDetails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.UUID;

@Component
public class StudentProfileClient {
    private final RestClient restClient;
    private final String internalServiceToken;

    public StudentProfileClient(
            @Value("${teachme.education-service-url}") String educationServiceUrl,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        if (internalServiceToken.getBytes(java.nio.charset.StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("INTERNAL_SERVICE_TOKEN must contain at least 32 bytes.");
        }
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(2));
        requestFactory.setReadTimeout(Duration.ofSeconds(3));
        this.restClient = RestClient.builder()
                .baseUrl(educationServiceUrl)
                .requestFactory(requestFactory)
                .build();
        this.internalServiceToken = internalServiceToken;
    }

    public void createRegistrationProfile(UUID userId, StudentRegistrationDetails details) {
        restClient.post()
                .uri("/internal/profiles")
                .header("X-Internal-Service-Token", internalServiceToken)
                .body(new RegistrationProfileRequest(
                        userId,
                        details.fullName(),
                        details.classId(),
                        details.guardianConsent()
                ))
                .retrieve()
                .toBodilessEntity();
    }

    private record RegistrationProfileRequest(
            UUID userId,
            String fullName,
            String classId,
            boolean guardianConsent
    ) {
    }
}