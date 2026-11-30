package com.teachme.sessions.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.UUID;

@Component
@Slf4j
public class SessionAuditClient {
    private final RestClient restClient;
    private final String internalServiceToken;

    public SessionAuditClient(
            @Value("${teachme.education-service-url}") String educationServiceUrl,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        this.restClient = RestClient.builder().baseUrl(educationServiceUrl).requestFactory(factory).build();
        this.internalServiceToken = internalServiceToken;
    }

    public void record(UUID actorId, String action, String resourceType, String resourceId, String details) {
        Runnable record = () -> {
            try {
                restClient.post().uri("/internal/audit")
                        .header("X-Internal-Service-Token", internalServiceToken)
                        .body(new AuditEventRequest(actorId, action, resourceType, resourceId, details))
                        .retrieve().toBodilessEntity();
            } catch (RuntimeException exception) {
                log.warn("Could not send session audit event to Education.", exception);
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    record.run();
                }
            });
        } else {
            record.run();
        }
    }

    private record AuditEventRequest(UUID actorId, String action, String resourceType, String resourceId, String details) { }
}