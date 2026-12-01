package com.teachme.education.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.repository.SchoolClassRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class LiveUpdatesHandler extends TextWebSocketHandler {
    private static final String USER_ID = "teachme.userId";
    private static final String CLASS_ID = "teachme.classId";

    private final ObjectMapper objectMapper;
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final Map<String, WebSocketSession> connected = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        UUID userId = (UUID) session.getAttributes().get(USER_ID);
        if (userId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("Authentication required"));
            return;
        }
        connected.put(session.getId(), session);
        send(session, Map.of("type", "connected"));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        UUID userId = (UUID) session.getAttributes().get(USER_ID);
        if (userId == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE);
            return;
        }
        JsonNode payload = objectMapper.readTree(message.getPayload());
        if (!"subscribe_class".equals(payload.path("action").asText())) {
            send(session, Map.of("type", "error", "message", "Action WebSocket inconnue."));
            return;
        }
        String classId = payload.path("classId").asText("");
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        boolean isAdministrator = "SUPERADMIN".equals(access.role());
        boolean belongsToClass = profiles.findById(userId).map(profile -> classId.equals(profile.getClassId())).orElse(false);
        boolean validAdministratorClass = isAdministrator && schoolClasses.existsById(classId);
        if (classId.isBlank() || (!validAdministratorClass && !belongsToClass)) {
            send(session, Map.of("type", "error", "message", "Accès à cette classe refusé."));
            return;
        }
        session.getAttributes().put(CLASS_ID, classId);
        send(session, Map.of("type", "subscribed", "classId", classId));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        connected.remove(session.getId());
    }

    public void sendUser(UUID userId, Object event) {
        connected.values().stream()
                .filter(session -> userId.equals(session.getAttributes().get(USER_ID)))
                .forEach(session -> sendSafely(session, event));
    }

    public void sendClass(String classId, Object event) {
        connected.values().stream()
                .filter(session -> classId.equals(session.getAttributes().get(CLASS_ID)))
                .forEach(session -> sendSafely(session, event));
    }


    private void sendSafely(WebSocketSession session, Object event) {
        if (!session.isOpen()) {
            connected.remove(session.getId());
            return;
        }
        try {
            send(session, event);
        } catch (IOException exception) {
            connected.remove(session.getId());
        }
    }

    private void send(WebSocketSession session, Object event) throws IOException {
        String payload = objectMapper.writeValueAsString(event);
        synchronized (session) {
            if (session.isOpen()) session.sendMessage(new TextMessage(payload));
        }
    }
}