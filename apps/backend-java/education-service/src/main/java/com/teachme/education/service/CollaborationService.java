package com.teachme.education.service;

import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CollaborationService {
    private static final int MAX_MESSAGES = 100;

    private final JdbcTemplate jdbc;
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final LiveUpdatesHandler liveUpdates;
    private final EmailNotificationService emailNotifications;
    private final AuditService audit;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<ContactResponse> contacts(Jwt identity) {
        Actor actor = actor(identity);
        List<ContactResponse> contacts = new ArrayList<>();
        if (actor.classId() != null || "SUPERADMIN".equals(actor.role())) {
            List<UUID> studentIds = (actor.classId() == null ? profiles.findAll() : profiles.findAllByClassId(actor.classId())).stream()
                    .map(StudentProfile::getUserId).filter(id -> !id.equals(actor.userId())).toList();
            authorization.userSummaries(studentIds).stream()
                    .filter(user -> "VALIDE".equals(user.status()))
                    .map(user -> new ContactResponse(user.userId(), user.nomComplet(), user.role(),
                            actor.classId() == null ? profiles.findById(user.userId()).map(StudentProfile::getClassId).orElse(null) : actor.classId()))
                    .forEach(contacts::add);
        }
        authorization.educators().stream()
                .filter(contact -> !contact.userId().equals(actor.userId()))
                .map(contact -> new ContactResponse(contact.userId(), contact.nomComplet(), contact.role(), null))
                .forEach(contacts::add);
        return contacts.stream().collect(Collectors.toMap(ContactResponse::userId, Function.identity(), (first, ignored) -> first))
                .values().stream().sorted((left, right) -> left.name().compareToIgnoreCase(right.name())).toList();
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> classMessages(Jwt identity, String requestedClassId, int requestedLimit) {
        Actor actor = actor(identity);
        String classId = classIdFor(actor, requestedClassId);
        int limit = Math.max(1, Math.min(requestedLimit, MAX_MESSAGES));
        List<MessageRow> rows = jdbc.query("""
                SELECT id, class_id, sender_id, recipient_id, content, created_at
                FROM chat_messages WHERE class_id = ? ORDER BY created_at DESC LIMIT ?
                """, this::messageRow, classId, limit);
        return toResponses(reverse(rows));
    }

    @Transactional
    public MessageResponse sendClassMessage(Jwt identity, String requestedClassId, String content) {
        Actor actor = actor(identity);
        String classId = classIdFor(actor, requestedClassId);
        String normalized = validateContent(content);
        Instant now = clock.instant();
        UUID messageId = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO chat_messages(id, class_id, sender_id, content, created_at)
                VALUES (?, ?, ?, ?, ?)
                """, messageId, classId, actor.userId(), normalized, now);
        MessageResponse response = new MessageResponse(messageId, "CLASS", classId, actor.userId(),
                actor.name(), null, null, normalized, now);
        Map<String, Object> event = Map.of("type", "class_message", "message", response);
        afterCommit(() -> liveUpdates.sendClass(classId, event));
        List<StudentProfile> classmates = profiles.findAllByClassId(classId);
        for (StudentProfile classmate : classmates) {
            if (classmate.getUserId().equals(actor.userId())) continue;
            createNotification(classmate.getUserId(), "CLASS_MESSAGE", "Nouveau message de classe",
                    actor.name() + " : " + excerpt(normalized), messageId.toString());
            AuthAuthorizationClient.UserContact contact = contact(classmate.getUserId());
            if (contact != null) afterCommit(() -> emailNotifications.send(contact.email(), "Nouveau message dans votre classe",
                    actor.name() + " a écrit dans le chat de classe :\n\n" + normalized));
        }
        audit.record(actor.userId(), "CHAT_CLASS_MESSAGE_SENT", "chat_message", messageId.toString(), classId);
        return response;
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> privateMessages(Jwt identity, UUID peerId, int requestedLimit) {
        Actor actor = actor(identity);
        requireConversationAccess(actor, peerId);
        int limit = Math.max(1, Math.min(requestedLimit, MAX_MESSAGES));
        List<MessageRow> rows = jdbc.query("""
                SELECT id, class_id, sender_id, recipient_id, content, created_at
                FROM chat_messages
                WHERE class_id IS NULL AND (
                    (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
                )
                ORDER BY created_at DESC LIMIT ?
                """, this::messageRow, actor.userId(), peerId, peerId, actor.userId(), limit);
        return toResponses(reverse(rows));
    }

    @Transactional
    public MessageResponse sendPrivateMessage(Jwt identity, UUID peerId, String content) {
        Actor actor = actor(identity);
        requireConversationAccess(actor, peerId);
        String normalized = validateContent(content);
        AuthAuthorizationClient.UserContact recipient = contact(peerId);
        if (recipient == null || !"VALIDE".equals(recipient.status())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Destinataire introuvable.");
        }
        Instant now = clock.instant();
        UUID messageId = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO chat_messages(id, sender_id, recipient_id, content, created_at)
                VALUES (?, ?, ?, ?, ?)
                """, messageId, actor.userId(), peerId, normalized, now);
        MessageResponse response = new MessageResponse(messageId, "PRIVATE", null, actor.userId(), actor.name(),
                peerId, recipient.nomComplet(), normalized, now);
        createNotification(peerId, "PRIVATE_MESSAGE", "Nouveau message privé",
                actor.name() + " : " + excerpt(normalized), messageId.toString());
        afterCommit(() -> liveUpdates.sendUser(peerId, Map.of("type", "private_message", "message", response)));
        afterCommit(() -> emailNotifications.send(recipient.email(), "Nouveau message TeachMe de " + actor.name(), normalized));
        audit.record(actor.userId(), "CHAT_PRIVATE_MESSAGE_SENT", "chat_message", messageId.toString(), peerId.toString());
        return response;
    }

    @Transactional(readOnly = true)
    public NotificationPage notifications(Jwt identity) {
        UUID userId = actor(identity).userId();
        List<NotificationResponse> items = jdbc.query("""
                SELECT id, notification_type, title, body, resource_id, created_at, read_at
                FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50
                """, (rs, row) -> notificationRow(rs), userId);
        Integer unread = jdbc.queryForObject("SELECT count(*) FROM user_notifications WHERE user_id = ? AND read_at IS NULL", Integer.class, userId);
        return new NotificationPage(items, unread == null ? 0 : unread);
    }

    @Transactional
    public void markNotificationRead(Jwt identity, UUID notificationId) {
        UUID userId = actor(identity).userId();
        int changed = jdbc.update("UPDATE user_notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL",
                clock.instant(), notificationId, userId);
        if (changed == 0) {
            Integer exists = jdbc.queryForObject("SELECT count(*) FROM user_notifications WHERE id = ? AND user_id = ?",
                    Integer.class, notificationId, userId);
            if (exists == null || exists == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification introuvable.");
        }
    }

    private void createNotification(UUID userId, String type, String title, String body, String resourceId) {
        UUID id = UUID.randomUUID();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO user_notifications(id, user_id, notification_type, title, body, resource_id, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, userId, type, title, excerpt(body), resourceId, now);
        afterCommit(() -> liveUpdates.sendUser(userId, Map.of("type", "notification", "notification",
                new NotificationResponse(id, type, title, excerpt(body), resourceId, now, null))));
    }

    private Actor actor(Jwt identity) {
        UUID userId;
        try {
            userId = UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
        AuthAuthorizationClient.Authorization authorization = this.authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(authorization.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour communiquer.");
        }
        String classId = "SUPERADMIN".equals(authorization.role()) ? null
                : profiles.findById(userId).map(StudentProfile::getClassId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Profil de classe requis."));
        String name = identity.getClaimAsString("name");
        if (name == null || name.isBlank()) name = identity.getClaimAsString("identifiant");
        if (name == null || name.isBlank()) {
            AuthAuthorizationClient.UserContact contact = contact(userId);
            if (contact != null) name = contact.nomComplet();
        }
        if (name == null || name.isBlank()) name = "Utilisateur";
        return new Actor(userId, authorization.role(), classId, name);
    }

    private Actor requireStudent(Actor actor) {
        if (actor.classId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette action est réservée aux membres d’une classe.");
        }
        return actor;
    }

    private String classIdFor(Actor actor, String requestedClassId) {
        if (actor.classId() != null) {
            if (requestedClassId != null && !requestedClassId.isBlank() && !actor.classId().equals(requestedClassId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès au chat d’une autre classe refusé.");
            }
            return actor.classId();
        }
        if (!"SUPERADMIN".equals(actor.role()) || requestedClassId == null || requestedClassId.isBlank()
                || !schoolClasses.existsById(requestedClassId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sélectionnez une classe valide pour ouvrir son chat.");
        }
        return requestedClassId;
    }

    private void requireConversationAccess(Actor actor, UUID peerId) {
        if (peerId == null || actor.userId().equals(peerId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Destinataire invalide.");
        }
        AuthAuthorizationClient.Authorization peer = authorization.currentAuthorization(peerId);
        if (!"VALIDE".equals(peer.status())) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Destinataire introuvable.");
        if ("SUPERADMIN".equals(actor.role()) || "SUPERADMIN".equals(peer.role())) return;
        String peerClass = profiles.findById(peerId).map(StudentProfile::getClassId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Destinataire introuvable."));
        if (!peerClass.equals(actor.classId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les messages privés sont limités aux membres d’une même classe.");
        }
    }

    private String validateContent(String content) {
        if (content == null || content.isBlank() || content.trim().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le message doit contenir entre 1 et 2 000 caractères.");
        }
        return content.trim();
    }

    private AuthAuthorizationClient.UserContact contact(UUID userId) {
        try {
            return authorization.contact(userId);
        } catch (org.springframework.web.client.HttpClientErrorException.NotFound exception) {
            return null;
        }
    }

    private List<MessageResponse> toResponses(List<MessageRow> rows) {
        List<UUID> ids = rows.stream().map(MessageRow::senderId).distinct().toList();
        Map<UUID, AuthAuthorizationClient.UserSummary> people = authorization.userSummaries(ids).stream()
                .collect(Collectors.toMap(AuthAuthorizationClient.UserSummary::userId, Function.identity()));
        return rows.stream().map(row -> {
            AuthAuthorizationClient.UserSummary sender = people.get(row.senderId());
            AuthAuthorizationClient.UserSummary recipient = row.recipientId() == null ? null : people.get(row.recipientId());
            return new MessageResponse(row.id(), row.classId() == null ? "PRIVATE" : "CLASS", row.classId(),
                    row.senderId(), sender == null ? "Utilisateur" : sender.nomComplet(), row.recipientId(),
                    recipient == null ? null : recipient.nomComplet(), row.content(), row.createdAt());
        }).toList();
    }

    private List<MessageRow> reverse(List<MessageRow> rows) {
        java.util.Collections.reverse(rows);
        return rows;
    }

    private MessageRow messageRow(ResultSet rs, int row) throws SQLException {
        return new MessageRow(rs.getObject("id", UUID.class), rs.getString("class_id"),
                rs.getObject("sender_id", UUID.class), rs.getObject("recipient_id", UUID.class),
                rs.getString("content"), rs.getTimestamp("created_at").toInstant());
    }

    private NotificationResponse notificationRow(ResultSet rs) throws SQLException {
        java.sql.Timestamp readAt = rs.getTimestamp("read_at");
        return new NotificationResponse(rs.getObject("id", UUID.class), rs.getString("notification_type"),
                rs.getString("title"), rs.getString("body"), rs.getString("resource_id"),
                rs.getTimestamp("created_at").toInstant(), readAt == null ? null : readAt.toInstant());
    }

    private String excerpt(String value) {
        return value.length() <= 500 ? value : value.substring(0, 497) + "...";
    }

    private void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private record Actor(UUID userId, String role, String classId, String name) { }
    private record MessageRow(UUID id, String classId, UUID senderId, UUID recipientId, String content, Instant createdAt) { }

    public record ContactResponse(UUID userId, String name, String role, String classId) { }
    public record MessageResponse(UUID id, String scope, String classId, UUID senderId, String senderName,
                                  UUID recipientId, String recipientName, String content, Instant createdAt) { }
    public record NotificationResponse(UUID id, String type, String title, String body, String resourceId,
                                      Instant createdAt, Instant readAt) { }
    public record NotificationPage(List<NotificationResponse> notifications, int unreadCount) { }
}