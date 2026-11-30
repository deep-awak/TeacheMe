package com.teachme.education.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LibraryService {
    private static final long MAX_FILE_BYTES = 50L * 1024 * 1024;
    private static final String RESOURCE_COLUMNS = "id, owner_id, folder_id, course_id, title, subject, resource_type, file_name, mime_type, file_size, visibility, drive_file_id, created_at, updated_at";
    private static final List<DefaultFolder> DEFAULT_FOLDERS = List.of(
            new DefaultFolder("lessons", "lessons"),
            new DefaultFolder("exercices", "exercices"),
            new DefaultFolder("livres", "livres"),
            new DefaultFolder("audio", "audio")
    );
    private static final Set<String> VISIBILITIES = Set.of("PRIVATE", "SHARED_WITH_USERS", "PUBLIC_PLATFORM");

    private final JdbcTemplate jdbc;
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;
    private final Clock clock;
    private final ObjectMapper objectMapper;

    @Transactional
    public Map<String, Object> list(Jwt identity, String scope, String folderId, String search, String cursor, int requestedLimit) {
        Actor actor = requireValidUser(identity);
        if (scope == null) scope = "owned";
        if (!Set.of("owned", "shared", "public").contains(scope)) throw badRequest("Filtre de bibliothèque invalide.");
        if (search != null && search.length() > 100) throw badRequest("Recherche trop longue.");
        String rootFolderId = ensureWorkspace(actor);
        List<FolderRow> folders = folderRows(actor.userId());
        List<ResourceRow> owned = resources("SELECT " + RESOURCE_COLUMNS + " FROM library_resources WHERE owner_id = ? ORDER BY created_at DESC", actor.userId());
        List<ResourceRow> shared = resources("""
                SELECT r.id, r.owner_id, r.folder_id, r.course_id, r.title, r.subject, r.resource_type, r.file_name,
                    r.mime_type, r.file_size, r.visibility, r.drive_file_id, r.created_at, r.updated_at
                FROM library_resources r JOIN library_resource_shares s ON s.resource_id = r.id
                WHERE s.user_id = ? AND r.owner_id <> ? AND r.visibility <> 'PUBLIC_PLATFORM'
                ORDER BY r.created_at DESC
                """, actor.userId(), actor.userId());
        List<ResourceRow> publicResources = resources("SELECT " + RESOURCE_COLUMNS + " FROM library_resources WHERE visibility = 'PUBLIC_PLATFORM' ORDER BY created_at DESC");
        List<ResourceRow> selected = switch (scope) {
            case "shared" -> shared;
            case "public" -> publicResources;
            default -> owned.stream().filter(resource -> folderId == null || folderId.equals(resource.folderId())).toList();
        };
        String query = search == null ? "" : search.trim().toLowerCase(Locale.forLanguageTag("fr"));
        if (!query.isEmpty()) {
            Map<UUID, AuthAuthorizationClient.UserSummary> owners = summaries(selected.stream().map(ResourceRow::ownerId).toList());
            selected = selected.stream().filter(resource -> (resource.title() + " " + resource.subject() + " " + resource.fileName() + " "
                    + Objects.toString(owners.get(resource.ownerId()) == null ? null : owners.get(resource.ownerId()).nomComplet(), ""))
                    .toLowerCase(Locale.forLanguageTag("fr")).contains(query)).toList();
        }
        selected = selected.stream().sorted(Comparator.comparing(ResourceRow::createdAt).reversed().thenComparing(ResourceRow::id, Comparator.reverseOrder())).toList();
        int total = selected.size();
        CursorPosition position = cursor == null || cursor.isBlank() ? null : decodeCursor(cursor);
        if (position != null) {
            selected = selected.stream().filter(resource -> resource.createdAt().toString().compareTo(position.createdAt()) < 0
                    || (resource.createdAt().toString().equals(position.createdAt()) && resource.id().compareTo(position.id()) < 0)).toList();
        }
        int limit = Math.max(1, Math.min(100, requestedLimit));
        boolean hasMore = selected.size() > limit;
        List<ResourceRow> page = selected.stream().limit(limit).toList();
        List<Map<String, Object>> resourceResponses = page.stream().map(this::resourceView).toList();
        Map<String, Integer> folderCounts = new LinkedHashMap<>();
        for (ResourceRow resource : owned) {
            if (resource.folderId() != null) folderCounts.merge(resource.folderId(), 1, Integer::sum);
        }
        String nextCursor = hasMore && !page.isEmpty()
                ? encodeCursor(new CursorPosition(page.getLast().id(), page.getLast().createdAt().toString())) : null;
        return linked(
                "rootFolderId", rootFolderId,
                "folders", folders.stream().map(this::folderView).toList(),
                "folderCounts", folderCounts,
                "counts", linked("owned", owned.size(), "sharedWithMe", shared.size(), "publicPlatform", publicResources.size()),
                "resources", linked("items", resourceResponses, "nextCursor", nextCursor, "hasMore", hasMore, "totalCount", total)
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listRecipients(Jwt identity, String search) {
        Actor actor = requireValidUser(identity);
        String query = search == null ? "" : search.trim().toLowerCase(Locale.forLanguageTag("fr"));
        if (query.length() > 80) throw badRequest("Recherche trop longue.");
        List<StudentProfile> allProfiles = profiles.findAll();
        Map<UUID, StudentProfile> profileById = allProfiles.stream().collect(Collectors.toMap(StudentProfile::getUserId, profile -> profile, (left, right) -> left));
        List<UUID> ids = allProfiles.stream().map(StudentProfile::getUserId).toList();
        Map<UUID, AuthAuthorizationClient.UserSummary> users = summaries(ids);
        List<Map<String, Object>> recipients = users.values().stream()
                .filter(user -> user.userId() != null && !user.userId().equals(actor.userId()) && "VALIDE".equals(user.status()))
                .filter(user -> query.isEmpty() || (user.identifiant() + " " + user.nomComplet()).toLowerCase(Locale.forLanguageTag("fr")).contains(query))
                .sorted(Comparator.comparing(AuthAuthorizationClient.UserSummary::identifiant, String.CASE_INSENSITIVE_ORDER))
                .limit(30)
                .map(user -> {
                    StudentProfile profile = profileById.get(user.userId());
                    String className = profile == null ? null : schoolClasses.findById(profile.getClassId()).map(SchoolClass::getNom).orElse(null);
                    return linked("id", user.userId().toString(), "identifiant", user.identifiant(), "nomComplet", user.nomComplet(),
                            "classeNom", className, "avatarId", avatarId(user.userId()));
                }).toList();
        return linked("recipients", recipients);
    }

    @Transactional
    public Map<String, Object> createFolder(Jwt identity, Map<String, Object> request) {
        Actor actor = requireValidUser(identity);
        String name = requiredText(text(request, "nom"), 1, 60, "Le nom du dossier est requis.");
        String rootId = ensureWorkspace(actor);
        String parentId = text(request, "parentId");
        if (parentId == null || parentId.isBlank()) parentId = rootId;
        requireOwnedFolder(actor.userId(), parentId);
        ensureUniqueFolderName(actor.userId(), parentId, name, null);
        Instant now = clock.instant();
        String id = "folder-" + UUID.randomUUID();
        jdbc.update("INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, created_at, updated_at) VALUES (?, ?, ?, ?, FALSE, FALSE, ?, ?)",
                id, actor.userId(), parentId, name, now, now);
        audit.record(actor.userId(), "LIBRARY_FOLDER_CREATED", "library_folder", id, "");
        return linked("folder", folderView(folderById(id)));
    }

    @Transactional
    public Map<String, Object> updateFolder(Jwt identity, String folderId, Map<String, Object> request) {
        Actor actor = requireValidUser(identity);
        ensureWorkspace(actor);
        FolderRow folder = requireOwnedFolder(actor.userId(), folderId);
        if (folder.isRoot()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le dossier racine de votre espace ne peut ni être renommé, ni déplacé, ni supprimé.");
        String name = request.containsKey("nom") ? requiredText(text(request, "nom"), 1, 60, "Le nom du dossier est requis.") : folder.name();
        String parentId = request.containsKey("parentId") ? text(request, "parentId") : folder.parentId();
        if (parentId == null || parentId.isBlank()) parentId = ensureRootId(actor.userId());
        requireOwnedFolder(actor.userId(), parentId);
        assertNoFolderCycle(actor.userId(), folderId, parentId);
        ensureUniqueFolderName(actor.userId(), parentId, name, folderId);
        jdbc.update("UPDATE library_folders SET name = ?, parent_id = ?, updated_at = ? WHERE id = ? AND owner_id = ?",
                name, parentId, clock.instant(), folderId, actor.userId());
        audit.record(actor.userId(), "LIBRARY_FOLDER_UPDATED", "library_folder", folderId, "");
        return linked("folder", folderView(folderById(folderId)));
    }

    @Transactional
    public void deleteFolder(Jwt identity, String folderId) {
        Actor actor = requireValidUser(identity);
        ensureWorkspace(actor);
        FolderRow target = requireOwnedFolder(actor.userId(), folderId);
        if (target.isRoot()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le dossier racine de votre espace ne peut ni être renommé, ni déplacé, ni supprimé.");
        Set<String> descendants = descendantFolderIds(actor.userId(), folderId);
        for (String id : descendants) jdbc.update("DELETE FROM library_resources WHERE owner_id = ? AND folder_id = ?", actor.userId(), id);
        jdbc.update("DELETE FROM library_folders WHERE id = ? AND owner_id = ?", folderId, actor.userId());
        audit.record(actor.userId(), "LIBRARY_FOLDER_DELETED", "library_folder", folderId, "");
    }

    @Transactional
    public Map<String, Object> upload(Jwt identity, String title, String subject, String courseId, String folderId,
            String visibility, String sharedIdentifiers, String noteContent, MultipartFile upload) {
        Actor actor = requireValidUser(identity);
        title = requiredText(title, 2, 120, "Titre requis.");
        subject = requiredText(subject, 2, 60, "Matière requise.");
        String selectedVisibility = visibility == null || visibility.isBlank() ? "PRIVATE" : visibility;
        if (!VISIBILITIES.contains(selectedVisibility)) throw badRequest("Visibilité de ressource invalide.");
        String rootId = ensureWorkspace(actor);
        if (folderId == null || folderId.isBlank()) folderId = rootId;
        requireOwnedFolder(actor.userId(), folderId);

        byte[] bytes;
        String originalName;
        String mimeType;
        try {
            if (upload != null && !upload.isEmpty()) {
                if (upload.getSize() > MAX_FILE_BYTES) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Le fichier dépasse la taille maximale autorisée.");
                bytes = upload.getBytes();
                originalName = upload.getOriginalFilename();
                mimeType = upload.getContentType();
            } else if (noteContent != null && !noteContent.isBlank()) {
                bytes = noteContent.trim().getBytes(StandardCharsets.UTF_8);
                originalName = title.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-") + ".txt";
                mimeType = "text/plain";
            } else {
                throw badRequest("Veuillez joindre un fichier ou saisir une note.");
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Impossible de lire le fichier transmis.");
        }
        originalName = safeFileName(originalName);
        if (bytes.length == 0 || bytes.length > MAX_FILE_BYTES) throw badRequest("Fichier vide ou trop volumineux.");
        String type = resourceType(originalName, bytes);
        mimeType = guessedMimeType(type, originalName);
        List<AuthAuthorizationClient.UserSummary> recipients = "SHARED_WITH_USERS".equals(selectedVisibility)
                ? resolveRecipients(parseIdentifiers(sharedIdentifiers)) : List.of();
        if ("SHARED_WITH_USERS".equals(selectedVisibility) && recipients.isEmpty()) {
            throw badRequest("Sélectionnez au moins un destinataire pour un partage privé.");
        }
        String id = "resource-" + UUID.randomUUID();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO library_resources(id, owner_id, folder_id, course_id, title, subject, resource_type,
                    file_name, mime_type, file_size, visibility, file_data, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, actor.userId(), folderId, blankToNull(courseId), title, subject, type, originalName,
                mimeType, bytes.length, selectedVisibility, bytes, now, now);
        if ("SHARED_WITH_USERS".equals(selectedVisibility)) saveShares(id, recipients);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_UPLOADED", "library_resource", id, selectedVisibility);
        return linked("resource", resourceView(resourceById(id)));
    }

    @Transactional
    public Map<String, Object> updateResource(Jwt identity, String id, Map<String, Object> request) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        String title = request.containsKey("titre") ? requiredText(text(request, "titre"), 2, 120, "Titre invalide.") : resource.title();
        String fileName = request.containsKey("fileName") ? safeFileName(requiredText(text(request, "fileName"), 1, 160, "Nom de fichier requis.")) : resource.fileName();
        String folderId = request.containsKey("folderId") ? text(request, "folderId") : resource.folderId();
        if (folderId != null) requireOwnedFolder(resource.ownerId(), folderId);
        jdbc.update("UPDATE library_resources SET title = ?, file_name = ?, folder_id = ?, updated_at = ? WHERE id = ?",
                title, fileName, folderId, clock.instant(), id);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_UPDATED", "library_resource", id, "");
        return linked("resource", resourceView(resourceById(id)));
    }

    @Transactional
    public void moveResource(Jwt identity, String id, String folderId) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        if (folderId != null) requireOwnedFolder(resource.ownerId(), folderId);
        jdbc.update("UPDATE library_resources SET folder_id = ?, updated_at = ? WHERE id = ?", folderId, clock.instant(), id);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_MOVED", "library_resource", id, Objects.toString(folderId, ""));
    }

    @Transactional
    public Map<String, Object> updateVisibility(Jwt identity, String id, Map<String, Object> request) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        String visibility = text(request, "visibility");
        if (!VISIBILITIES.contains(visibility)) throw badRequest("Visibilité de ressource invalide.");
        List<String> identifiers = parseIdentifiers(request.get("sharedWithIdentifiants"));
        List<UUID> directIds = parseUuids(request.get("sharedWithIds"));
        List<AuthAuthorizationClient.UserSummary> recipients = new ArrayList<>(resolveRecipients(identifiers));
        if (!directIds.isEmpty()) {
            Map<UUID, AuthAuthorizationClient.UserSummary> byId = summaries(directIds);
            for (UUID idValue : directIds) {
                AuthAuthorizationClient.UserSummary recipient = byId.get(idValue);
                if (recipient == null || !"VALIDE".equals(recipient.status())) throw badRequest("Un destinataire est introuvable ou non validé.");
                recipients.add(recipient);
            }
        }
        recipients = recipients.stream().filter(user -> !actor.userId().equals(user.userId())).collect(Collectors.toMap(
                AuthAuthorizationClient.UserSummary::userId, user -> user, (first, second) -> first, LinkedHashMap::new)).values().stream().toList();
        if ("SHARED_WITH_USERS".equals(visibility) && recipients.isEmpty()) throw badRequest("Sélectionnez au moins un destinataire pour un partage privé.");
        jdbc.update("UPDATE library_resources SET visibility = ?, updated_at = ? WHERE id = ?", visibility, clock.instant(), id);
        jdbc.update("DELETE FROM library_resource_shares WHERE resource_id = ?", id);
        if ("SHARED_WITH_USERS".equals(visibility)) saveShares(id, recipients);
        audit.record(actor.userId(), "LIBRARY_VISIBILITY_CHANGED", "library_resource", id, visibility);
        return linked("resource", resourceView(resourceById(id)));
    }

    @Transactional
    public Map<String, Object> share(Jwt identity, String id, List<String> identifiers) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        List<AuthAuthorizationClient.UserSummary> recipients = resolveRecipients(identifiers);
        if (recipients.isEmpty()) throw badRequest("Destinataire requis.");
        List<AuthAuthorizationClient.UserSummary> others = recipients.stream().filter(user -> !actor.userId().equals(user.userId())).toList();
        if (others.isEmpty()) throw badRequest("Le destinataire ne peut pas être vous-même.");
        saveShares(id, others);
        jdbc.update("UPDATE library_resources SET visibility = 'SHARED_WITH_USERS', updated_at = ? WHERE id = ?", clock.instant(), id);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_SHARED", "library_resource", id, "recipients=" + others.size());
        return linked("resource", resourceView(resourceById(id)));
    }

    @Transactional
    public Map<String, Object> unshare(Jwt identity, String id, String recipientId) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        UUID userId;
        try { userId = UUID.fromString(recipientId); }
        catch (RuntimeException exception) { throw badRequest("Destinataire invalide."); }
        jdbc.update("DELETE FROM library_resource_shares WHERE resource_id = ? AND user_id = ?", id, userId);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_UNSHARED", "library_resource", id, "");
        return linked("resource", resourceView(resourceById(id)));
    }

    @Transactional(readOnly = true)
    public DownloadedFile download(Jwt identity, String id) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        boolean allowed = actor.userId().equals(resource.ownerId()) || "SUPERADMIN".equals(actor.role())
                || "PUBLIC_PLATFORM".equals(resource.visibility()) || shareExists(id, actor.userId());
        if (!allowed) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous n’avez pas la permission d’accéder à ce fichier.");
        byte[] data = jdbc.queryForObject("SELECT file_data FROM library_resources WHERE id = ?", byte[].class, id);
        if (data == null) throw new ResponseStatusException(HttpStatus.GONE, "Le fichier historique n’a pas encore été récupéré depuis son stockage d’origine.");
        return new DownloadedFile(resource.fileName(), resource.mimeType(), data == null ? new byte[0] : data);
    }

    @Transactional
    public void deleteResource(Jwt identity, String id) {
        Actor actor = requireValidUser(identity);
        ResourceRow resource = resourceById(id);
        requireOwnerOrAdmin(actor, resource);
        jdbc.update("DELETE FROM library_resources WHERE id = ?", id);
        audit.record(actor.userId(), "LIBRARY_RESOURCE_DELETED", "library_resource", id, "");
    }

    private Actor requireValidUser(Jwt identity) {
        UUID userId = parseUserId(identity);
        AuthAuthorizationClient.Authorization authorizationInfo = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(authorizationInfo.status())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé avant cette action.");
        return new Actor(userId, authorizationInfo.role());
    }

    private String ensureWorkspace(Actor actor) {
        String rootId = ensureRootId(actor.userId());
        Instant now = clock.instant();
        for (DefaultFolder folder : DEFAULT_FOLDERS) {
            String id = "folder-default-" + actor.userId() + "-" + folder.key();
            jdbc.update("""
                    INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, default_key, created_at, updated_at)
                    VALUES (?, ?, ?, ?, FALSE, TRUE, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """, id, actor.userId(), rootId, folder.name(), folder.key(), now, now);
        }
        return rootId;
    }

    private String ensureRootId(UUID ownerId) {
        String id = "folder-root-" + ownerId;
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, created_at, updated_at)
                VALUES (?, ?, NULL, ?, TRUE, TRUE, ?, ?)
                ON CONFLICT (id) DO NOTHING
                """, id, ownerId, "user_" + ownerId, now, now);
        return id;
    }

    private List<ResourceRow> resources(String sql, Object... args) {
        return jdbc.query(sql, (rs, row) -> new ResourceRow(rs.getString("id"), rs.getObject("owner_id", UUID.class),
                rs.getString("folder_id"), rs.getString("course_id"), rs.getString("title"), rs.getString("subject"),
                rs.getString("resource_type"), rs.getString("file_name"), rs.getString("mime_type"), rs.getLong("file_size"),
                rs.getString("visibility"), rs.getString("drive_file_id"), rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()), args);
    }

    private List<FolderRow> folderRows(UUID ownerId) {
        return jdbc.query("SELECT * FROM library_folders WHERE owner_id = ? ORDER BY is_root DESC, created_at, name",
                (rs, row) -> new FolderRow(rs.getString("id"), rs.getObject("owner_id", UUID.class), rs.getString("parent_id"),
                        rs.getString("name"), rs.getBoolean("is_root"), rs.getBoolean("is_default"), rs.getString("default_key"),
                        rs.getString("drive_folder_id"), rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant()), ownerId);
    }

    private Map<String, Object> resourceView(ResourceRow resource) {
        List<UUID> sharedIds = jdbc.query("SELECT user_id FROM library_resource_shares WHERE resource_id = ? ORDER BY shared_at",
                (rs, row) -> rs.getObject(1, UUID.class), resource.id());
        Map<UUID, AuthAuthorizationClient.UserSummary> userSummaries = summariesWithExtra(sharedIds, List.of(resource.ownerId()));
        AuthAuthorizationClient.UserSummary owner = userSummaries.get(resource.ownerId());
        List<String> identifiers = sharedIds.stream().map(userSummaries::get).filter(Objects::nonNull)
                .map(AuthAuthorizationClient.UserSummary::identifiant).filter(Objects::nonNull).toList();
        return linked("id", resource.id(), "titre", resource.title(), "matiere", resource.subject(), "type", resource.type(),
                "fileName", resource.fileName(), "mimeType", resource.mimeType(), "sizeBytes", resource.sizeBytes(),
                "ownerId", resource.ownerId().toString(), "ownerNom", owner == null ? "Étudiant" : owner.nomComplet(),
                "visibility", resource.visibility(), "sharedWithIds", sharedIds.stream().map(UUID::toString).toList(),
                "sharedWithIdentifiants", identifiers, "folderId", resource.folderId(), "driveFileId", resource.driveFileId(),
                "courseId", resource.courseId(), "createdAt", resource.createdAt().toString(), "updatedAt", resource.updatedAt().toString());
    }

    private Map<String, Object> folderView(FolderRow folder) {
        return linked("id", folder.id(), "ownerId", folder.ownerId().toString(), "parentId", folder.parentId(),
                "driveFolderId", folder.driveFolderId(), "nom", folder.name(), "isRoot", folder.isRoot(), "isDefault", folder.isDefault(),
                "defaultKey", folder.defaultKey(), "createdAt", folder.createdAt().toString(), "updatedAt", folder.updatedAt().toString());
    }

    private ResourceRow resourceById(String id) {
        List<ResourceRow> rows = resources("SELECT * FROM library_resources WHERE id = ?", id);
        return rows.stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ressource introuvable."));
    }

    private FolderRow folderById(String id) {
        List<FolderRow> rows = jdbc.query("SELECT * FROM library_folders WHERE id = ?", (rs, row) -> new FolderRow(
                rs.getString("id"), rs.getObject("owner_id", UUID.class), rs.getString("parent_id"), rs.getString("name"),
                rs.getBoolean("is_root"), rs.getBoolean("is_default"), rs.getString("default_key"),
                rs.getString("drive_folder_id"), rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant()), id);
        return rows.stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dossier introuvable."));
    }

    private FolderRow requireOwnedFolder(UUID ownerId, String id) {
        FolderRow folder = folderById(id);
        if (!ownerId.equals(folder.ownerId())) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Dossier introuvable dans votre espace.");
        return folder;
    }

    private void assertNoFolderCycle(UUID ownerId, String folderId, String proposedParentId) {
        Map<String, FolderRow> byId = folderRows(ownerId).stream().collect(Collectors.toMap(FolderRow::id, row -> row));
        String current = proposedParentId;
        Set<String> visited = new java.util.HashSet<>();
        while (current != null && visited.add(current)) {
            if (folderId.equals(current)) throw badRequest("Impossible de déplacer un dossier dans lui-même ou un de ses sous-dossiers.");
            FolderRow row = byId.get(current);
            current = row == null ? null : row.parentId();
        }
    }

    private Set<String> descendantFolderIds(UUID ownerId, String rootId) {
        List<FolderRow> folders = folderRows(ownerId);
        Set<String> result = new java.util.HashSet<>();
        result.add(rootId);
        boolean added;
        do {
            added = false;
            for (FolderRow folder : folders) {
                if (folder.parentId() != null && result.contains(folder.parentId()) && result.add(folder.id())) added = true;
            }
        } while (added);
        return result;
    }

    private void ensureUniqueFolderName(UUID ownerId, String parentId, String name, String exceptId) {
        Integer duplicate = jdbc.queryForObject("""
                SELECT count(*) FROM library_folders WHERE owner_id = ? AND COALESCE(parent_id, '') = COALESCE(?, '')
                    AND lower(name) = lower(?) AND (? IS NULL OR id <> ?)
                """, Integer.class, ownerId, parentId, name, exceptId, exceptId);
        if (duplicate != null && duplicate > 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Un dossier porte déjà ce nom à cet emplacement.");
    }

    private void saveShares(String resourceId, List<AuthAuthorizationClient.UserSummary> recipients) {
        for (AuthAuthorizationClient.UserSummary recipient : recipients) {
            if (recipient.userId() != null) jdbc.update("INSERT INTO library_resource_shares(resource_id, user_id, shared_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                    resourceId, recipient.userId(), clock.instant());
        }
    }

    private List<AuthAuthorizationClient.UserSummary> resolveRecipients(List<String> identifiers) {
        if (identifiers.isEmpty()) return List.of();
        if (identifiers.size() > 50) throw badRequest("Le partage est limité à 50 destinataires.");
        List<String> normalized = identifiers.stream().map(String::trim).filter(value -> !value.isBlank()).distinct().toList();
        List<AuthAuthorizationClient.UserSummary> recipients = authorization.userSummariesByIdentifiants(normalized);
        Set<String> found = recipients.stream().map(user -> user.identifiant().toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        if (normalized.stream().anyMatch(value -> !found.contains(value.toLowerCase(Locale.ROOT)))) throw badRequest("Un destinataire est introuvable.");
        if (recipients.stream().anyMatch(user -> !"VALIDE".equals(user.status()))) throw badRequest("Un destinataire n’a pas un compte validé.");
        return recipients;
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> summaries(Collection<UUID> ids) {
        Map<UUID, AuthAuthorizationClient.UserSummary> result = new HashMap<>();
        List<UUID> values = ids.stream().filter(Objects::nonNull).distinct().toList();
        for (int start = 0; start < values.size(); start += 100) {
            authorization.userSummaries(values.subList(start, Math.min(start + 100, values.size())))
                    .forEach(user -> result.put(user.userId(), user));
        }
        return result;
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> summariesWithExtra(Collection<UUID> ids, Collection<UUID> extra) {
        List<UUID> all = new ArrayList<>(ids);
        all.addAll(extra);
        return summaries(all);
    }

    private List<String> parseIdentifiers(Object raw) {
        if (raw == null) return List.of();
        if (raw instanceof Collection<?> values) return values.stream().map(Object::toString).map(String::trim).filter(value -> !value.isBlank()).distinct().toList();
        String text = raw.toString().trim();
        if (text.isBlank()) return List.of();
        if (text.startsWith("[")) {
            try {
                JsonNode values = objectMapper.readTree(text);
                List<String> parsed = new ArrayList<>();
                values.forEach(value -> { if (value.isTextual()) parsed.add(value.asText().trim()); });
                return parsed.stream().filter(value -> !value.isBlank()).distinct().toList();
            } catch (IOException exception) {
                throw badRequest("Liste de destinataires invalide.");
            }
        }
        return java.util.Arrays.stream(text.split(",")).map(String::trim).filter(value -> !value.isBlank()).distinct().toList();
    }

    private List<UUID> parseUuids(Object raw) {
        List<String> values = parseIdentifiers(raw);
        try { return values.stream().map(UUID::fromString).toList(); }
        catch (RuntimeException exception) { throw badRequest("Identifiant de destinataire invalide."); }
    }

    private boolean shareExists(String resourceId, UUID userId) {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM library_resource_shares WHERE resource_id = ? AND user_id = ?", Integer.class, resourceId, userId);
        return count != null && count > 0;
    }

    private void requireOwnerOrAdmin(Actor actor, ResourceRow resource) {
        if (!actor.userId().equals(resource.ownerId()) && !"SUPERADMIN".equals(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne pouvez modifier que vos propres ressources.");
        }
    }

    private String resourceType(String fileName, byte[] bytes) {
        String extension = extension(fileName);
        if ("pdf".equals(extension)) {
            if (bytes.length < 5 || !new String(bytes, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-")) throw badRequest("Le fichier PDF n’est pas valide.");
            return "PDF";
        }
        if (Set.of("doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp").contains(extension)) {
            boolean zip = bytes.length > 3 && bytes[0] == 'P' && bytes[1] == 'K';
            boolean ole = bytes.length >= 8 && (bytes[0] & 0xff) == 0xD0 && (bytes[1] & 0xff) == 0xCF
                    && (bytes[2] & 0xff) == 0x11 && (bytes[3] & 0xff) == 0xE0;
            if (!zip && !ole) throw badRequest("Le document Office n’est pas valide.");
            return "OFFICE";
        }
        if (Set.of("txt", "md").contains(extension)) return "NOTE";
        if (Set.of("mp4", "webm", "mov", "m4v").contains(extension)) return "VIDEO";
        if (Set.of("mp3", "wav", "ogg", "m4a", "aac").contains(extension)) return "AUDIO";
        throw badRequest("Type de fichier non autorisé.");
    }

    private static String guessedMimeType(String type, String fileName) {
        if ("PDF".equals(type)) return "application/pdf";
        if ("NOTE".equals(type)) return "text/plain; charset=utf-8";
        if ("VIDEO".equals(type)) return "video/" + extension(fileName);
        if ("AUDIO".equals(type)) return "audio/" + extension(fileName);
        return "application/vnd.openxmlformats-officedocument";
    }

    private static String extension(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private static String safeFileName(String fileName) {
        if (fileName == null) throw badRequest("Nom de fichier requis.");
        String normalized = fileName.replace('\\', '/');
        normalized = normalized.substring(normalized.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (normalized.isBlank() || normalized.length() > 160) throw badRequest("Nom de fichier invalide.");
        return normalized;
    }

    private CursorPosition decodeCursor(String cursor) {
        try {
            JsonNode json = objectMapper.readTree(Base64.getUrlDecoder().decode(cursor));
            String id = json.path("id").asText();
            String createdAt = json.path("createdAt").asText();
            Instant.parse(createdAt);
            if (id.isBlank()) throw new IllegalArgumentException("empty id");
            return new CursorPosition(id, createdAt);
        } catch (Exception exception) {
            throw badRequest("Curseur de pagination invalide.");
        }
    }

    private String encodeCursor(CursorPosition cursor) {
        try { return Base64.getUrlEncoder().withoutPadding().encodeToString(objectMapper.writeValueAsString(cursor).getBytes(StandardCharsets.UTF_8)); }
        catch (IOException exception) { throw new IllegalStateException("Impossible de créer le curseur.", exception); }
    }

    private static Map<String, Object> linked(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i += 2) result.put((String) values[i], values[i + 1]);
        return result;
    }

    private static String text(Map<String, Object> request, String key) {
        Object value = request.get(key);
        return value == null ? null : value.toString().trim();
    }

    private static String requiredText(String value, int min, int max, String message) {
        if (value == null || value.trim().length() < min || value.trim().length() > max) throw badRequest(message);
        return value.trim();
    }

    private static String blankToNull(String value) { return value == null || value.isBlank() ? null : value; }
    private static int avatarId(UUID id) { return Math.floorMod(id.hashCode(), 24); }

    private static UUID parseUserId(Jwt identity) {
        try { return UUID.fromString(identity.getSubject()); }
        catch (RuntimeException exception) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide."); }
    }

    private static ResponseStatusException badRequest(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }

    public record DownloadedFile(String fileName, String mimeType, byte[] content) { }
    private record Actor(UUID userId, String role) { }
    private record DefaultFolder(String key, String name) { }
    private record CursorPosition(String id, String createdAt) { }
    private record FolderRow(String id, UUID ownerId, String parentId, String name, boolean isRoot, boolean isDefault,
            String defaultKey, String driveFolderId, Instant createdAt, Instant updatedAt) { }
    private record ResourceRow(String id, UUID ownerId, String folderId, String courseId, String title, String subject,
            String type, String fileName, String mimeType, long sizeBytes, String visibility, String driveFileId, Instant createdAt, Instant updatedAt) { }
}