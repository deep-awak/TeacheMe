package com.teachme.education.controller;

import com.teachme.education.service.AuditService;
import com.teachme.education.service.CollaborationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class CollaborationController {
    private final CollaborationService collaboration;
    private final AuditService audit;

    @GetMapping("/api/messages/contacts")
    public Map<String, List<CollaborationService.ContactResponse>> contacts(@AuthenticationPrincipal Jwt identity) {
        return Map.of("contacts", collaboration.contacts(identity));
    }

    @GetMapping("/api/messages/class")
    public Map<String, List<CollaborationService.MessageResponse>> classMessages(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam(required = false) String classId,
            @RequestParam(defaultValue = "50") int limit
    ) {
        return Map.of("messages", collaboration.classMessages(identity, classId, limit));
    }

    @PostMapping("/api/messages/class")
    public Map<String, CollaborationService.MessageResponse> sendClassMessage(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody SendMessageRequest request
    ) {
        return Map.of("message", collaboration.sendClassMessage(identity, request.classId(), request.content()));
    }

    @GetMapping("/api/messages/private/{peerId}")
    public Map<String, List<CollaborationService.MessageResponse>> privateMessages(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID peerId,
            @RequestParam(defaultValue = "50") int limit
    ) {
        return Map.of("messages", collaboration.privateMessages(identity, peerId, limit));
    }

    @PostMapping("/api/messages/private/{peerId}")
    public Map<String, CollaborationService.MessageResponse> sendPrivateMessage(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID peerId,
            @Valid @RequestBody SendMessageRequest request
    ) {
        return Map.of("message", collaboration.sendPrivateMessage(identity, peerId, request.content()));
    }

    @GetMapping("/api/notifications")
    public CollaborationService.NotificationPage notifications(@AuthenticationPrincipal Jwt identity) {
        return collaboration.notifications(identity);
    }

    @PostMapping("/api/notifications/{notificationId}/read")
    public Map<String, Boolean> markNotificationRead(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID notificationId
    ) {
        collaboration.markNotificationRead(identity, notificationId);
        return Map.of("ok", true);
    }

    @GetMapping("/api/admin/audit")
    public Map<String, List<Map<String, Object>>> auditEvents(@AuthenticationPrincipal Jwt identity) {
        return Map.of("events", audit.listForAdministrator(identity));
    }

    public record SendMessageRequest(@NotBlank @Size(max = 2000) String content,
                                    @Size(max = 64) String classId) { }
}