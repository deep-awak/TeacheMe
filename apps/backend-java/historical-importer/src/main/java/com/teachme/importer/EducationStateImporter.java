package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

final class EducationStateImporter {
    private static final Map<String, String> LEGACY_CLASS_IDS = Map.of(
            "cls-men-11eme", "cls-primaire-cp", "cls-men-10eme", "cls-primaire-ce1",
            "cls-men-9eme", "cls-primaire-ce2", "cls-men-8eme", "cls-primaire-cm1",
            "cls-men-7eme", "cls-primaire-cm2", "cls-men-6eme", "cls-college-6e",
            "cls-men-5eme", "cls-college-5e", "cls-men-4eme", "cls-college-4e", "cls-men-3eme", "cls-college-3e"
    );
    private static final List<String> DEFAULT_FOLDER_KEYS = List.of("lessons", "exercices", "livres", "audio");

    private final LegacySnapshot snapshot;
    private final Map<String, String> classIds = new HashMap<>();
    private final Map<String, String> folderIds = new HashMap<>();
    private final Map<String, String> groupIds = new HashMap<>();
    private final Map<String, String> publicationIds = new HashMap<>();
    private final Map<String, String> assessmentIds = new HashMap<>();
    private final Map<String, String> officialProgramIds = new HashMap<>();

    EducationStateImporter(LegacySnapshot snapshot) { this.snapshot = snapshot; }

    Map<String, String> importState(DatabaseConnection target) throws SQLException {
        try (Connection connection = DriverManager.getConnection(target.url(), target.user(), target.password())) {
            connection.setAutoCommit(false);
            try {
                importClasses(connection);
                prepareStableIdMaps();
                importProfiles(connection);
                importCourses(connection);
                importGroups(connection);
                importPosts(connection);
                importPublications(connection);
                importProposals(connection);
                importFolders(connection);
                importResources(connection);
                importAssessments(connection);
                importOfficialPrograms(connection);
                importOfficialProgramChunks(connection);
                importLearningProgress(connection);
                importBadges(connection);
                importBulletins(connection);
                importBulletinAudits(connection);
                connection.commit();
                return Map.copyOf(classIds);
            } catch (Exception exception) {
                connection.rollback();
                if (exception instanceof SQLException sqlException) throw sqlException;
                throw new IllegalStateException("L’import des données Education a échoué.", exception);
            }
        }
    }

    private void importClasses(Connection connection) throws SQLException {
        for (JsonNode schoolClass : snapshot.elements(snapshot.array("classes"))) {
            String sourceId = ImportSupport.value(snapshot, schoolClass, "id");
            String id = LEGACY_CLASS_IDS.getOrDefault(sourceId, sourceId);
            String name = ImportSupport.value(snapshot, schoolClass, "nom", "Classe").trim();
            String level = ImportSupport.value(snapshot, schoolClass, "niveau", "Autre").trim();
            String normalizedName = name.toLowerCase(Locale.ROOT);
            String normalizedLevel = level.toLowerCase(Locale.ROOT);
            String existing = findClassId(connection, normalizedName, normalizedLevel);
            if (existing == null) {
                ImportSupport.execute(connection, """
                        INSERT INTO school_classes(id, nom, niveau, normalized_name, normalized_level, created_at)
                        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                        """, id, name, level, normalizedName, normalizedLevel,
                        snapshot.instant(schoolClass, "createdAt", Instant.now()));
                existing = findClassId(connection, normalizedName, normalizedLevel);
            }
            if (existing == null) existing = id;
            classIds.put(sourceId, existing);
            classIds.put(id, existing);
        }
        LEGACY_CLASS_IDS.forEach((source, canonical) -> classIds.putIfAbsent(source, canonical));
    }

    private String findClassId(Connection connection, String normalizedName, String normalizedLevel) throws SQLException {
        try (PreparedStatement query = connection.prepareStatement("SELECT id FROM school_classes WHERE normalized_name = ? AND normalized_level = ?")) {
            query.setString(1, normalizedName);
            query.setString(2, normalizedLevel);
            try (ResultSet result = query.executeQuery()) { return result.next() ? result.getString(1) : null; }
        }
    }

    private void prepareStableIdMaps() {
        for (JsonNode publication : snapshot.elements(snapshot.array("globalPublications"))) {
            String sourceId = ImportSupport.value(snapshot, publication, "id");
            publicationIds.put(sourceId, ImportSupport.boundedId(sourceId, 100));
        }
        for (JsonNode assessment : snapshot.elements(snapshot.array("assessments"))) {
            String sourceId = ImportSupport.value(snapshot, assessment, "id");
            assessmentIds.put(sourceId, ImportSupport.boundedId(sourceId, 80));
        }
        for (JsonNode program : snapshot.elements(snapshot.array("officialPrograms"))) {
            String sourceId = ImportSupport.value(snapshot, program, "id");
            officialProgramIds.put(sourceId, ImportSupport.boundedId(sourceId, 100));
        }
    }

    private void importProfiles(Connection connection) throws SQLException {
        for (JsonNode user : snapshot.elements(snapshot.array("users"))) {
            String sourceClass = ImportSupport.value(snapshot, user, "classeId");
            if (sourceClass == null) continue;
            String classId = classIds.getOrDefault(sourceClass, LEGACY_CLASS_IDS.getOrDefault(sourceClass, sourceClass));
            if (!classExists(connection, classId)) continue;
            UUID userId = snapshot.userUuid(ImportSupport.value(snapshot, user, "id"));
            Instant createdAt = snapshot.instant(user, "createdAt", Instant.now());
            Instant consentAt = snapshot.instant(user, "guardianConsentAt", null);
            ImportSupport.execute(connection, """
                    INSERT INTO student_profiles(user_id, full_name, class_id, bio, avatar_id, guardian_consent_at, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id) DO NOTHING
                    """, userId, ImportSupport.value(snapshot, user, "nomComplet", "Étudiant"), classId,
                    ImportSupport.value(snapshot, user, "bio", ""), snapshot.integer(user, "avatarId", Math.floorMod(userId.hashCode(), 24)),
                    consentAt, createdAt, createdAt);
        }
    }

    private boolean classExists(Connection connection, String classId) throws SQLException {
        try (PreparedStatement query = connection.prepareStatement("SELECT 1 FROM school_classes WHERE id = ?")) {
            query.setString(1, classId);
            try (ResultSet result = query.executeQuery()) { return result.next(); }
        }
    }

    private void importCourses(Connection connection) throws SQLException {
        for (JsonNode course : snapshot.elements(snapshot.array("courses"))) {
            String courseId = ImportSupport.boundedId(ImportSupport.value(snapshot, course, "id"), 64);
            String sourceClassId = ImportSupport.value(snapshot, course, "classeId");
            String classId = classIds.getOrDefault(sourceClassId, sourceClassId);
            if (classId == null || !classExists(connection, classId)) continue;
            String resourceType = ImportSupport.value(snapshot, course, "typeRessource",
                    ImportSupport.value(snapshot, course, "typeResource", "LECON"));
            if (!Set.of("LECON", "EXERCICE", "EXAMEN", "CONCOURS").contains(resourceType)) resourceType = "LECON";
            UUID authorId = resolveAuthorId(course);
            ImportSupport.execute(connection, """
                    INSERT INTO courses(id, titre, matiere, class_id, school_year, resource_type, chapitre, description,
                        author_user_id, author_name, is_public, video_id, video_credit, illustration, created_at,
                        video_title, video_duration, official_program_id, official_program_section_id, youtube_search_url, quiz)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """, courseId,
                    boundedText(ImportSupport.value(snapshot, course, "titre", "Cours"), 120),
                    boundedText(ImportSupport.value(snapshot, course, "matiere", "Général"), 80), classId,
                    boundedText(ImportSupport.value(snapshot, course, "anneeScolaire", "2025-2026"), 20), resourceType,
                    boundedText(ImportSupport.value(snapshot, course, "chapitre"), 120),
                    boundedText(ImportSupport.value(snapshot, course, "description", ""), 4000),
                    authorId, boundedText(ImportSupport.value(snapshot, course, "auteurNom", "Enseignant"), 80),
                    snapshot.bool(course, "isPublic", false), boundedText(ImportSupport.value(snapshot, course, "videoId"), 64),
                    boundedText(ImportSupport.value(snapshot, course, "videoCredit"), 200), boundedText(ImportSupport.value(snapshot, course, "illustration"), 120),
                    snapshot.instant(course, "createdAt", Instant.now()), boundedText(ImportSupport.value(snapshot, course, "videoTitle"), 200),
                    boundedText(ImportSupport.value(snapshot, course, "videoDuration"), 40),
                    officialProgramIds.getOrDefault(ImportSupport.value(snapshot, course, "officialProgramId"), ImportSupport.value(snapshot, course, "officialProgramId")),
                    boundedText(ImportSupport.value(snapshot, course, "officialProgramSectionId"), 120),
                    boundedText(ImportSupport.value(snapshot, course, "youtubeSearchUrl"), 1000),
                    ImportSupport.jsonb(snapshot, course.path("quiz")));
            importCourseAssets(connection, course, courseId);
        }
    }

    private UUID resolveAuthorId(JsonNode course) {
        UUID authorId = ImportSupport.uuid(snapshot, course, "authorId");
        if (authorId != null) return authorId;
        String authorName = ImportSupport.value(snapshot, course, "auteurNom");
        for (JsonNode user : snapshot.elements(snapshot.array("users"))) {
            if (authorName != null && authorName.equals(ImportSupport.value(snapshot, user, "nomComplet"))) {
                return snapshot.userUuid(ImportSupport.value(snapshot, user, "id"));
            }
        }
        return UUID.nameUUIDFromBytes(ImportSupport.value(snapshot, course, "id", "legacy-course").getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private void importCourseAssets(Connection connection, JsonNode course, String courseId) throws SQLException {
        for (JsonNode asset : snapshot.elements(course.path("assets"))) {
            String storageKey = ImportSupport.value(snapshot, asset, "storageKey");
            byte[] content = snapshot.localFile(storageKey);
            String assetId = ImportSupport.value(snapshot, asset, "id");
            UUID id;
            try { id = UUID.fromString(assetId); }
            catch (RuntimeException exception) { id = UUID.nameUUIDFromBytes(assetId.getBytes(java.nio.charset.StandardCharsets.UTF_8)); }
            String sourceUrl = snapshot.trustedLegacyPublicMediaUrl(ImportSupport.value(snapshot, asset, "url"));
            if (content == null) content = snapshot.downloadLegacyPublicMedia(sourceUrl, 52_428_800);
            DetectedCourseMedia media = content == null ? null : detectCourseMedia(content);
            if (media != null) {
                storageKey = media.folder() + "/" + id + media.extension();
                snapshot.copyCourseAsset(storageKey, content);
            } else {
                storageKey = null;
                System.out.println("AVERTISSEMENT : contenu média non récupéré; métadonnées conservées : " + assetId);
            }
            String fileName = boundedText(ImportSupport.value(snapshot, asset, "fileName", "fichier"), 180);
            String mimeType = media == null
                    ? boundedText(ImportSupport.value(snapshot, asset, "mimeType", "application/octet-stream"), 80)
                    : media.mimeType();
            long size = content == null ? snapshot.integer(asset, "sizeBytes", 1) : content.length;
            size = Math.max(1, Math.min(52_428_800, size));
            ImportSupport.execute(connection, """
                    INSERT INTO course_assets(id, course_id, file_name, mime_type, size_bytes, storage_key, source_url, uploaded_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, id, courseId,
                    fileName, mimeType, size, storageKey, sourceUrl, snapshot.instant(asset, "uploadedAt", Instant.now()));
        }
    }

    private static DetectedCourseMedia detectCourseMedia(byte[] content) {
        if (content.length >= 5 && new String(content, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF")) {
            return new DetectedCourseMedia("pdf", ".pdf", "application/pdf");
        }
        if (content.length >= 8 && (content[0] & 0xff) == 0x89 && content[1] == 'P' && content[2] == 'N' && content[3] == 'G') {
            return new DetectedCourseMedia("images", ".png", "image/png");
        }
        if (content.length >= 3 && (content[0] & 0xff) == 0xff && (content[1] & 0xff) == 0xd8 && (content[2] & 0xff) == 0xff) {
            return new DetectedCourseMedia("images", ".jpg", "image/jpeg");
        }
        if (content.length >= 12 && "RIFF".equals(new String(content, 0, 4, java.nio.charset.StandardCharsets.US_ASCII))
                && "WEBP".equals(new String(content, 8, 4, java.nio.charset.StandardCharsets.US_ASCII))) {
            return new DetectedCourseMedia("images", ".webp", "image/webp");
        }
        if (content.length >= 12 && "ftyp".equals(new String(content, 4, 4, java.nio.charset.StandardCharsets.US_ASCII))) {
            return new DetectedCourseMedia("videos", ".mp4", "video/mp4");
        }
        if (content.length >= 4 && (content[0] & 0xff) == 0x1a && (content[1] & 0xff) == 0x45
                && (content[2] & 0xff) == 0xdf && (content[3] & 0xff) == 0xa3) {
            return new DetectedCourseMedia("videos", ".webm", "video/webm");
        }
        return null;
    }

    private void importGroups(Connection connection) throws SQLException {
        for (JsonNode group : snapshot.elements(snapshot.array("classGroups"))) {
            String classSource = ImportSupport.value(snapshot, group, "classeId");
            String classId = classIds.getOrDefault(classSource, classSource);
            if (classId == null || !classExists(connection, classId)) continue;
            String sourceGroupId = ImportSupport.value(snapshot, group, "id");
            String groupId = ImportSupport.boundedId(sourceGroupId, 80);
            groupIds.put(sourceGroupId, groupId);
            UUID delegateId = ImportSupport.uuid(snapshot, group, "delegateId");
            ImportSupport.execute(connection, """
                    INSERT INTO community_groups(id, class_id, ordinal, delegate_id, created_at)
                    VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, groupId, classId, snapshot.integer(group, "ordinal", 1), delegateId,
                    snapshot.instant(group, "createdAt", Instant.now()));
            int position = 0;
            for (JsonNode member : snapshot.elements(group.path("memberIds"))) {
                UUID userId = snapshot.userUuid(snapshot.text(member));
                ImportSupport.execute(connection, """
                        INSERT INTO community_group_members(group_id, user_id, joined_at) VALUES (?, ?, ?)
                        ON CONFLICT DO NOTHING
                        """, groupId, userId, snapshot.instant(group, "createdAt", Instant.now()).plusMillis(position++));
            }
        }
        importElections(connection);
    }

    private void importElections(Connection connection) throws SQLException {
        for (JsonNode election : snapshot.elements(snapshot.array("delegateElections"))) {
            String id = ImportSupport.boundedId(ImportSupport.value(snapshot, election, "id"), 100);
            String sourceGroupId = ImportSupport.value(snapshot, election, "groupId");
            String groupId = groupIds.getOrDefault(sourceGroupId, sourceGroupId);
            String status = ImportSupport.value(snapshot, election, "status", "CLOTUREE");
            if (!Set.of("OUVERTE", "CLOTUREE", "EGALITE").contains(status)) status = "EGALITE";
            UUID winner = ImportSupport.uuid(snapshot, election, "winnerId");
            ImportSupport.execute(connection, """
                    INSERT INTO delegate_elections(id, group_id, started_at, closes_at, status, winner_id)
                    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, id, groupId, snapshot.instant(election, "startedAt", Instant.now()),
                    snapshot.instant(election, "closesAt", Instant.now()), status, winner);
            Set<UUID> candidateIds = new HashSet<>();
            for (JsonNode candidate : snapshot.elements(election.path("candidateIds"))) {
                UUID candidateId = snapshot.userUuid(snapshot.text(candidate));
                candidateIds.add(candidateId);
                ImportSupport.execute(connection, "INSERT INTO delegate_election_candidates(election_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
                        id, candidateId);
            }
            JsonNode totals = election.path("voteCounts");
            if (totals.isObject()) {
                Iterator<Map.Entry<String, JsonNode>> fields = totals.fields();
                while (fields.hasNext()) {
                    Map.Entry<String, JsonNode> field = fields.next();
                    UUID candidateId = snapshot.userUuid(field.getKey());
                    int count = Math.max(0, field.getValue().asInt());
                    if (candidateIds.contains(candidateId) && count > 0) {
                        ImportSupport.execute(connection, """
                                INSERT INTO delegate_election_historical_votes(election_id, candidate_id, vote_count)
                                VALUES (?, ?, ?) ON CONFLICT DO NOTHING
                                """, id, candidateId, count);
                    }
                }
            }
            for (JsonNode voter : snapshot.elements(election.path("votedUserIds"))) {
                ImportSupport.execute(connection, "INSERT INTO delegate_election_historical_voters(election_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
                        id, snapshot.userUuid(snapshot.text(voter)));
            }
        }
    }

    private void importPosts(Connection connection) throws SQLException {
        for (JsonNode post : snapshot.elements(snapshot.array("communityPosts"))) {
            String id = ImportSupport.boundedId(ImportSupport.value(snapshot, post, "id"), 100);
            String sourceGroupId = ImportSupport.value(snapshot, post, "groupId");
            String groupId = groupIds.get(sourceGroupId);
            if (groupId == null) continue;
            ImportSupport.execute(connection, """
                    INSERT INTO community_posts(id, group_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """, id, groupId, snapshot.userUuid(post, "authorId"),
                    boundedText(ImportSupport.value(snapshot, post, "content", ""), 2000), snapshot.instant(post, "createdAt", Instant.now()));
            for (JsonNode likedBy : snapshot.elements(post.path("likedByIds"))) {
                ImportSupport.execute(connection, "INSERT INTO community_post_likes(post_id, user_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                        id, snapshot.userUuid(snapshot.text(likedBy)), snapshot.instant(post, "createdAt", Instant.now()));
            }
            importComments(connection, id, post.path("comments"), "community_post_comments", "post_id");
        }
    }

    private void importPublications(Connection connection) throws SQLException {
        for (JsonNode publication : snapshot.elements(snapshot.array("globalPublications"))) {
            String sourceId = ImportSupport.value(snapshot, publication, "id");
            String id = ImportSupport.boundedId(sourceId, 100);
            publicationIds.put(sourceId, id);
            String type = ImportSupport.value(snapshot, publication, "type", "ANNONCE");
            if (!Set.of("ANNONCE", "LECON", "QUIZ", "CONCOURS", "EVENEMENT").contains(type)) type = "ANNONCE";
            String sourceClassId = ImportSupport.value(snapshot, publication, "classeId");
            String classId = sourceClassId == null ? null : classIds.getOrDefault(sourceClassId, sourceClassId);
            if (classId != null && !classExists(connection, classId)) classId = null;
            ImportSupport.execute(connection, """
                    INSERT INTO global_publications(id, type, class_id, title, content, author_id, created_at, image_key,
                        video_id, event_starts_at, event_format, event_lieu, event_period, quiz_correct_index)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, id, type, classId, ImportSupport.value(snapshot, publication, "titre", "Actualité"),
                    ImportSupport.value(snapshot, publication, "contenu", ""), snapshot.userUuid(publication, "authorId"),
                    snapshot.instant(publication, "createdAt", Instant.now()), ImportSupport.value(snapshot, publication, "imageKey"),
                    ImportSupport.value(snapshot, publication, "videoId"), snapshot.instant(publication, "eventStartsAt", null),
                    ImportSupport.value(snapshot, publication, "eventFormat"), ImportSupport.value(snapshot, publication, "eventLieu"),
                    ImportSupport.value(snapshot, publication, "eventPeriod"), nullableInt(publication.path("quizCorrectIndex")));
            int position = 0;
            for (JsonNode option : snapshot.elements(publication.path("quizOptions"))) {
                if (position == 6) break;
                ImportSupport.execute(connection, "INSERT INTO global_publication_quiz_options(publication_id, position, option_text) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                        id, position++, boundedText(snapshot.text(option), 160));
            }
            for (JsonNode response : snapshot.elements(publication.path("quizResponses"))) {
                int optionIndex = snapshot.integer(response, "optionIndex", -1);
                if (optionIndex < 0 || optionIndex >= Math.min(6, publication.path("quizOptions").size())) continue;
                ImportSupport.execute(connection, """
                        INSERT INTO global_publication_quiz_responses(publication_id, user_id, option_index, answered_at)
                        VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING
                        """, id, snapshot.userUuid(response, "userId"), optionIndex,
                        snapshot.instant(response, "answeredAt", Instant.now()));
            }
            for (JsonNode like : snapshot.elements(publication.path("likedByIds"))) {
                ImportSupport.execute(connection, "INSERT INTO global_publication_likes(publication_id, user_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                        id, snapshot.userUuid(snapshot.text(like)), snapshot.instant(publication, "createdAt", Instant.now()));
            }
            importComments(connection, id, publication.path("comments"), "global_publication_comments", "publication_id");
            for (JsonNode participant : snapshot.elements(publication.path("eventParticipantIds"))) {
                ImportSupport.execute(connection, "INSERT INTO global_publication_event_participants(publication_id, user_id, registered_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                        id, snapshot.userUuid(snapshot.text(participant)), snapshot.instant(publication, "createdAt", Instant.now()));
            }
        }
    }

    private void importComments(Connection connection, String parentId, JsonNode comments, String table, String parentColumn) throws SQLException {
        if (!Set.of("community_post_comments", "global_publication_comments").contains(table)) throw new IllegalArgumentException("Table de commentaires non autorisée.");
        for (JsonNode comment : snapshot.elements(comments)) {
            ImportSupport.execute(connection, "INSERT INTO " + table + "(id, " + parentColumn + ", author_id, content, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING",
                    ImportSupport.boundedId(ImportSupport.value(snapshot, comment, "id"), 100), parentId, snapshot.userUuid(comment, "authorId"),
                    boundedText(ImportSupport.value(snapshot, comment, "content", ""), 500), snapshot.instant(comment, "createdAt", Instant.now()));
        }
    }

    private void importProposals(Connection connection) throws SQLException {
        for (JsonNode proposal : snapshot.elements(snapshot.array("eventProposals"))) {
            String publicationId = publicationIds.get(ImportSupport.value(snapshot, proposal, "publishedPublicationId"));
            String id = ImportSupport.boundedId(ImportSupport.value(snapshot, proposal, "id"), 100);
            ImportSupport.execute(connection, """
                    INSERT INTO event_proposals(id, full_name, email, organization, title, proposal_type, format, venue,
                        desired_period, description, volunteer_commitment, contact_consent, created_at, published_at, published_publication_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, id, boundedText(ImportSupport.value(snapshot, proposal, "nomComplet", "Visiteur"), 80),
                    ImportSupport.value(snapshot, proposal, "email", "unknown@example.invalid"), ImportSupport.value(snapshot, proposal, "organisation"),
                    ImportSupport.value(snapshot, proposal, "titre", "Proposition"), ImportSupport.value(snapshot, proposal, "type", "AUTRE"),
                    ImportSupport.value(snapshot, proposal, "format", "EN_LIGNE"), ImportSupport.value(snapshot, proposal, "lieu"),
                    ImportSupport.value(snapshot, proposal, "periodeSouhaitee"), ImportSupport.value(snapshot, proposal, "description", ""),
                    snapshot.bool(proposal, "engagementBenevole", false), snapshot.bool(proposal, "consentementCoordonnees", false),
                    snapshot.instant(proposal, "createdAt", Instant.now()), snapshot.instant(proposal, "publishedAt", null),
                    publicationId);
        }
    }

    private void importFolders(Connection connection) throws SQLException {
        List<JsonNode> sourceFolders = snapshot.elements(snapshot.array("libraryFolders"));
        for (JsonNode folder : sourceFolders) {
            String oldId = ImportSupport.value(snapshot, folder, "id");
            UUID ownerId = snapshot.userUuid(folder, "ownerId");
            String defaultKey = ImportSupport.value(snapshot, folder, "defaultKey");
            String newId = snapshot.bool(folder, "isRoot", false) ? rootFolderId(ownerId)
                    : DEFAULT_FOLDER_KEYS.contains(defaultKey) ? defaultFolderId(ownerId, defaultKey) : ImportSupport.boundedId(oldId, 100);
            folderIds.put(oldId, newId);
        }
        for (JsonNode user : snapshot.elements(snapshot.array("users"))) {
            UUID ownerId = snapshot.userUuid(ImportSupport.value(snapshot, user, "id"));
            Instant createdAt = snapshot.instant(user, "createdAt", Instant.now());
            String rootId = rootFolderId(ownerId);
            String driveRoot = ImportSupport.value(snapshot, user, "driveRootFolderId");
            ImportSupport.execute(connection, """
                    INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, created_at, updated_at)
                    VALUES (?, ?, NULL, ?, TRUE, TRUE, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, rootId, ownerId, "user_" + ImportSupport.value(snapshot, user, "id"), createdAt, createdAt);
            for (String key : DEFAULT_FOLDER_KEYS) {
                ImportSupport.execute(connection, """
                        INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, default_key, created_at, updated_at)
                        VALUES (?, ?, ?, ?, FALSE, TRUE, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                        """, defaultFolderId(ownerId, key), ownerId, rootId, key, key, createdAt, createdAt);
            }
            if (driveRoot != null) ImportSupport.execute(connection, "UPDATE library_folders SET drive_folder_id = ? WHERE id = ? AND drive_folder_id IS NULL", driveRoot, rootId);
        }
        for (JsonNode folder : sourceFolders) {
            String oldId = ImportSupport.value(snapshot, folder, "id");
            UUID ownerId = snapshot.userUuid(folder, "ownerId");
            String id = folderIds.get(oldId);
            String parentSource = ImportSupport.value(snapshot, folder, "parentId");
            String parent = parentSource == null ? rootFolderId(ownerId) : folderIds.getOrDefault(parentSource, rootFolderId(ownerId));
            ImportSupport.execute(connection, """
                    INSERT INTO library_folders(id, owner_id, parent_id, name, is_root, is_default, default_key, drive_folder_id, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO UPDATE SET drive_folder_id = COALESCE(library_folders.drive_folder_id, EXCLUDED.drive_folder_id)
                    """, id, ownerId, snapshot.bool(folder, "isRoot", false) ? null : parent,
                    ImportSupport.value(snapshot, folder, "nom", "Dossier"), snapshot.bool(folder, "isRoot", false),
                    snapshot.bool(folder, "isDefault", false), ImportSupport.value(snapshot, folder, "defaultKey"),
                    ImportSupport.value(snapshot, folder, "driveFolderId"), snapshot.instant(folder, "createdAt", Instant.now()),
                    snapshot.instant(folder, "updatedAt", snapshot.instant(folder, "createdAt", Instant.now())));
        }
    }

    private void importResources(Connection connection) throws SQLException {
        for (JsonNode resource : snapshot.elements(snapshot.array("resources"))) {
            String id = ImportSupport.boundedId(ImportSupport.value(snapshot, resource, "id"), 100);
            UUID owner = snapshot.userUuid(resource, "ownerId");
            String folderSource = ImportSupport.value(snapshot, resource, "folderId");
            String folder = folderSource == null ? null : folderIds.getOrDefault(folderSource, folderSource);
            String visibility = ImportSupport.value(snapshot, resource, "visibility", "PRIVATE");
            if ("SHARED".equals(visibility)) visibility = "SHARED_WITH_USERS";
            if ("PUBLISHED".equals(visibility)) visibility = "PUBLIC_PLATFORM";
            if (!Set.of("PRIVATE", "SHARED_WITH_USERS", "PUBLIC_PLATFORM").contains(visibility)) visibility = "PRIVATE";
            String type = ImportSupport.value(snapshot, resource, "type", "NOTE");
            if (!Set.of("PDF", "OFFICE", "VIDEO", "AUDIO", "NOTE").contains(type)) type = "NOTE";
            byte[] data = snapshot.localFile(ImportSupport.value(snapshot, resource, "storageKey"));
            long size = snapshot.integer(resource, "sizeBytes", data == null ? 0 : data.length);
            String mimeType = ImportSupport.value(snapshot, resource, "mimeType", "application/octet-stream");
            String rootId = rootFolderId(owner);
            ImportSupport.execute(connection, """
                    INSERT INTO library_resources(id, owner_id, folder_id, course_id, title, subject, resource_type,
                        file_name, mime_type, file_size, visibility, file_data, drive_file_id, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, id, owner, folder == null ? rootId : folder, ImportSupport.value(snapshot, resource, "courseId"),
                    ImportSupport.value(snapshot, resource, "titre", "Ressource"), ImportSupport.value(snapshot, resource, "matiere", "Général"),
                    type, ImportSupport.value(snapshot, resource, "fileName", "document"), mimeType, size, visibility, data,
                    ImportSupport.value(snapshot, resource, "driveFileId"), snapshot.instant(resource, "createdAt", Instant.now()),
                    snapshot.instant(resource, "updatedAt", snapshot.instant(resource, "createdAt", Instant.now())));
            for (JsonNode sharedId : snapshot.elements(resource.path("sharedWithIds"))) {
                ImportSupport.execute(connection, "INSERT INTO library_resource_shares(resource_id, user_id, shared_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                        id, snapshot.userUuid(snapshot.text(sharedId)), snapshot.instant(resource, "createdAt", Instant.now()));
            }
        }
    }

    private void importAssessments(Connection connection) throws SQLException {
        for (JsonNode assessment : snapshot.elements(snapshot.array("assessments"))) {
            String sourceId = ImportSupport.value(snapshot, assessment, "id");
            assessmentIds.put(sourceId, ImportSupport.boundedId(sourceId, 80));
        }
        for (JsonNode assessment : snapshot.elements(snapshot.array("assessments"))) {
            String sourceClass = ImportSupport.value(snapshot, assessment, "classeId");
            String classId = classIds.getOrDefault(sourceClass, sourceClass);
            if (classId == null || !classExists(connection, classId)) continue;
            ImportSupport.execute(connection, """
                    INSERT INTO assessments(id, class_id, title, subject, instructions, starts_at, ends_at, questions, created_by, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, assessmentIds.get(ImportSupport.value(snapshot, assessment, "id")), classId,
                    ImportSupport.value(snapshot, assessment, "titre", "Évaluation"), ImportSupport.value(snapshot, assessment, "matiere", "Général"),
                    ImportSupport.value(snapshot, assessment, "consigne", ""), snapshot.instant(assessment, "startsAt", Instant.now()),
                    snapshot.instant(assessment, "endsAt", Instant.now().plusSeconds(3600)), ImportSupport.jsonb(snapshot, assessment.path("questions")),
                    snapshot.userUuid(assessment, "createdBy"), snapshot.instant(assessment, "createdAt", Instant.now()));
            for (JsonNode attempt : snapshot.elements(assessment.path("attempts"))) {
                ImportSupport.execute(connection, """
                        INSERT INTO assessment_attempts(id, assessment_id, user_id, answers, score, submitted_at)
                        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (assessment_id, user_id) DO NOTHING
                        """, UUID.nameUUIDFromBytes((assessmentIds.get(ImportSupport.value(snapshot, assessment, "id")) + ":" + ImportSupport.value(snapshot, attempt, "userId")).getBytes(java.nio.charset.StandardCharsets.UTF_8)),
                        assessmentIds.get(ImportSupport.value(snapshot, assessment, "id")), snapshot.userUuid(attempt, "userId"),
                        ImportSupport.jsonb(snapshot, attempt.path("answers")), snapshot.integer(attempt, "score", 0),
                        snapshot.instant(attempt, "submittedAt", Instant.now()));
            }
        }
    }

    private void importOfficialPrograms(Connection connection) throws SQLException {
        Set<String> importedClasses = new HashSet<>();
        Set<String> availablePrograms = new HashSet<>();
        for (JsonNode program : snapshot.elements(snapshot.array("officialPrograms"))) {
            String sourceProgramId = ImportSupport.value(snapshot, program, "id");
            String programId = officialProgramIds.get(sourceProgramId);
            String sourceClass = ImportSupport.value(snapshot, program, "classeId");
            String classId = classIds.getOrDefault(sourceClass, sourceClass);
            if (classId == null || !classExists(connection, classId) || !importedClasses.add(classId)) continue;
            String storagePath = ImportSupport.value(snapshot, program, "storagePath");
            String originalPath = storagePath;
            byte[] programFile = storagePath != null && !storagePath.startsWith("github:")
                    ? snapshot.localFile(storagePath) : null;
            if (programFile == null) programFile = snapshot.downloadLegacyPublicMedia(storagePath, 52_428_800);
            if (programFile != null && !isPdf(programFile)) programFile = null;
            if (programFile != null && programFile.length > 0) {
                storagePath = "programmes-officiels/" + UUID.nameUUIDFromBytes(sourceProgramId.getBytes(java.nio.charset.StandardCharsets.UTF_8)) + ".pdf";
                snapshot.copyCourseAsset(storagePath, programFile);
            } else {
                boolean remoteReference = originalPath != null && (originalPath.startsWith("github:")
                        || originalPath.startsWith("https://") || originalPath.startsWith("http://"));
                storagePath = null;
                if (remoteReference) {
                    System.out.println("AVERTISSEMENT : programme officiel non récupéré; référence conservée : " + sourceProgramId);
                }
            }
            String status = ImportSupport.value(snapshot, program, "status", "EN_ATTENTE");
            if (!Set.of("EN_ATTENTE", "TELECHARGE", "INDEXE").contains(status)) status = "EN_ATTENTE";
            String publicationStatus = ImportSupport.value(snapshot, program, "publicationStatus", "NON_ANALYSE");
            if (!Set.of("NON_ANALYSE", "BROUILLON", "VALIDEE", "PUBLIEE").contains(publicationStatus)) publicationStatus = "NON_ANALYSE";
            String error = ImportSupport.value(snapshot, program, "error");
            if (originalPath != null && storagePath == null) {
                status = "EN_ATTENTE";
                error = "Fichier source historique non récupéré pendant l’import.";
            }
            String sourceUrl = ImportSupport.value(snapshot, program, "sourceUrl");
            if ((sourceUrl == null || sourceUrl.isBlank()) && originalPath != null && originalPath.startsWith("github:")) {
                sourceUrl = snapshot.trustedLegacyPublicMediaUrl(originalPath);
            }
            ImportSupport.execute(connection, """
                    INSERT INTO official_programs(id, class_id, class_name, level, source_url, storage_key, download_name,
                        updated_at, status, extracted_text_length, chunk_count, error, publication_status, plan, published_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                    """, programId, classId,
                    ImportSupport.value(snapshot, program, "classeNom", "Classe"), ImportSupport.value(snapshot, program, "niveau", "Autre"),
                    boundedText(sourceUrl, 1000), storagePath,
                    boundedText(ImportSupport.value(snapshot, program, "downloadName", "programme.pdf"), 180), snapshot.instant(program, "updatedAt", Instant.now()),
                    status, snapshot.integer(program, "extractedTextLength", 0),
                    snapshot.integer(program, "chunkCount", 0), error,
                    publicationStatus,
                    program.path("plan").isNull() ? null : ImportSupport.jsonb(snapshot, program.path("plan")),
                    snapshot.instant(program, "publishedAt", null));
            if (programExists(connection, programId)) availablePrograms.add(programId);
        }
        importedOfficialProgramIds.addAll(availablePrograms);
    }

    private void importOfficialProgramChunks(Connection connection) throws SQLException {
        for (JsonNode chunk : snapshot.elements(snapshot.array("officialProgramChunks"))) {
            String sourceProgramId = ImportSupport.value(snapshot, chunk, "programId");
            String programId = officialProgramIds.getOrDefault(sourceProgramId, sourceProgramId);
            if (!importedOfficialProgramIds.contains(programId)) continue;
            String sourceClass = ImportSupport.value(snapshot, chunk, "classeId");
            String classId = classIds.getOrDefault(sourceClass, sourceClass);
            if (classId == null || !classExists(connection, classId)) continue;
            ImportSupport.execute(connection, """
                    INSERT INTO official_program_chunks(id, program_id, class_id, class_name, level, subject, content)
                    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, ImportSupport.boundedId(ImportSupport.value(snapshot, chunk, "id"), 64), programId, classId,
                    ImportSupport.value(snapshot, chunk, "classeNom", "Classe"), ImportSupport.value(snapshot, chunk, "niveau", "Autre"),
                    ImportSupport.value(snapshot, chunk, "matiere"), ImportSupport.value(snapshot, chunk, "content", ""));
        }
    }

    private void importLearningProgress(Connection connection) throws SQLException {
        for (JsonNode progress : snapshot.elements(snapshot.array("learningProgress"))) {
            String sourceProgramId = ImportSupport.value(snapshot, progress, "programId");
            String programId = officialProgramIds.getOrDefault(sourceProgramId, sourceProgramId);
            if (!importedOfficialProgramIds.contains(programId)) continue;
            UUID userId = snapshot.userUuid(progress, "userId");
            ImportSupport.execute(connection, """
                    INSERT INTO learning_progress(id, user_id, program_id, xp, weekly_xp, weekly_period, league, chapters, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, program_id) DO NOTHING
                    """, UUID.nameUUIDFromBytes((userId + ":" + programId).getBytes(java.nio.charset.StandardCharsets.UTF_8)),
                    userId, programId, snapshot.integer(progress, "xp", 0), snapshot.integer(progress, "weeklyXp", 0),
                    ImportSupport.value(snapshot, progress, "weeklyPeriod", ""), safeLeague(ImportSupport.value(snapshot, progress, "league", "BRONZE")),
                    ImportSupport.jsonb(snapshot, progress.path("chapters")), snapshot.instant(progress, "updatedAt", Instant.now()));
        }
    }

    private void importBadges(Connection connection) throws SQLException {
        for (JsonNode badge : snapshot.elements(snapshot.array("profileBadges"))) {
            ImportSupport.execute(connection, """
                    INSERT INTO profile_badges(id, user_id, code, title, description, category, earned_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                    """, ImportSupport.value(snapshot, badge, "id"), snapshot.userUuid(badge, "userId"),
                    boundedText(ImportSupport.value(snapshot, badge, "code", "UNKNOWN"), 80),
                    boundedText(ImportSupport.value(snapshot, badge, "title", "Badge"), 120),
                    boundedText(ImportSupport.value(snapshot, badge, "description", ""), 500), safeBadgeCategory(ImportSupport.value(snapshot, badge, "category", "QUIZ")),
                    snapshot.instant(badge, "earnedAt", Instant.now()));
        }
    }

    private void importBulletins(Connection connection) throws SQLException {
        for (JsonNode bulletin : snapshot.elements(snapshot.array("bulletins"))) {
            LegacySnapshot.EncryptedBulletin encrypted = snapshot.encryptBulletin(ImportSupport.value(snapshot, bulletin, "encryptedPayload"));
            String fingerprint = ImportSupport.value(snapshot, bulletin, "fingerprint", encrypted.fingerprint());
            byte[] attachment = snapshot.localFile(ImportSupport.value(snapshot, bulletin, "attachmentStorageKey"));
            if (attachment != null) attachment = snapshot.encryptAttachment(attachment);
            ImportSupport.execute(connection, """
                    INSERT INTO student_bulletins(id, student_id, period, encrypted_payload, fingerprint, encrypted_attachment,
                        attachment_name, profile_summary_consent, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, ImportSupport.value(snapshot, bulletin, "id"), snapshot.userUuid(bulletin, "etudiantId"),
                    ImportSupport.value(snapshot, bulletin, "periode", "Période inconnue"), encrypted.payload(), fingerprint, attachment,
                    ImportSupport.value(snapshot, bulletin, "attachmentName"), snapshot.bool(bulletin, "profileSummaryConsent", false),
                    snapshot.instant(bulletin, "createdAt", Instant.now()));
        }
    }

    private void importBulletinAudits(Connection connection) throws SQLException {
        Map<String, UUID> userIdsByIdentifier = new HashMap<>();
        for (JsonNode user : snapshot.elements(snapshot.array("users"))) {
            userIdsByIdentifier.put(ImportSupport.value(snapshot, user, "identifiant", "").toLowerCase(Locale.ROOT),
                    snapshot.userUuid(ImportSupport.value(snapshot, user, "id")));
        }
        for (JsonNode audit : snapshot.elements(snapshot.array("bulletinAudits"))) {
            String adminName = ImportSupport.value(snapshot, audit, "superadminIdentifiant", "").toLowerCase(Locale.ROOT);
            UUID adminId = userIdsByIdentifier.get(adminName);
            if (adminId == null) continue;
            ImportSupport.execute(connection, """
                    INSERT INTO bulletin_decryption_audits(id, bulletin_id, administrator_id, accessed_at)
                    VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                    """, ImportSupport.value(snapshot, audit, "id"), ImportSupport.value(snapshot, audit, "bulletinId"),
                    adminId, snapshot.instant(audit, "accessedAt", Instant.now()));
        }
    }

    private static Integer nullableInt(JsonNode value) { return value == null || value.isNull() ? null : value.asInt(); }

    private boolean programExists(Connection connection, String id) throws SQLException {
        try (PreparedStatement query = connection.prepareStatement("SELECT 1 FROM official_programs WHERE id = ?")) {
            query.setString(1, id);
            try (ResultSet result = query.executeQuery()) { return result.next(); }
        }
    }

    private static String safeLeague(String value) {
        return Set.of("BRONZE", "ARGENT", "OR", "PLATINE").contains(value) ? value : "BRONZE";
    }

    private static String safeBadgeCategory(String value) {
        return Set.of("QUIZ", "CONCOURS", "EVENEMENT", "ELECTION").contains(value) ? value : "QUIZ";
    }

    private static boolean isPdf(byte[] content) {
        return content != null && content.length >= 5
                && new String(content, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-");
    }

    private static String boundedText(String value, int maxLength) {
        if (value == null) return null;
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }

    private static String rootFolderId(UUID owner) { return "folder-root-" + owner; }
    private static String defaultFolderId(UUID owner, String key) { return "folder-default-" + owner + "-" + key; }
    private final Set<String> importedOfficialProgramIds = new HashSet<>();
    private record DetectedCourseMedia(String folder, String extension, String mimeType) { }
}