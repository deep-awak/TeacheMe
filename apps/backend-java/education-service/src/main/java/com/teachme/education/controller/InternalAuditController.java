package com.teachme.education.controller;

import com.teachme.education.service.AuditService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

@RestController
public class InternalAuditController {
    private final AuditService audit;
    private final String internalServiceToken;

    public InternalAuditController(
            AuditService audit,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        this.audit = audit;
        this.internalServiceToken = internalServiceToken;
    }

    @PostMapping("/internal/audit")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @Valid @RequestBody AuditEventRequest request
    ) {
        if (!MessageDigest.isEqual(internalServiceToken.getBytes(StandardCharsets.UTF_8),
                serviceToken.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Service interne non autorisé.");
        }
        audit.record(request.actorId(), request.action(), request.resourceType(), request.resourceId(), request.details());
    }

    public record AuditEventRequest(
            @NotNull UUID actorId,
            @NotBlank @Size(max = 80) String action,
            @NotBlank @Size(max = 80) String resourceType,
            @Size(max = 120) String resourceId,
            @Size(max = 500) String details
    ) {
        public AuditEventRequest {
            if (details == null) details = "";
        }
    }
}