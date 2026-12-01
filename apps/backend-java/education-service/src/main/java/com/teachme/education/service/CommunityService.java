package com.teachme.education.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommunityService {
    private static final int GROUP_CAPACITY = 25;
    private static final Duration ELECTION_DURATION = Duration.ofHours(1);
    private static final Set<String> PROPOSAL_TYPES = Set.of("SALON_ETUDIANT", "DECOUVERTE_METIERS", "ATELIER_ORIENTATION", "AUTRE");
    private static final Set<String> FORMATS = Set.of("EN_LIGNE", "PRESENTIEL", "HYBRIDE");
    private static final Set<String> PUBLICATION_TYPES = Set.of("ANNONCE", "LECON", "QUIZ", "CONCOURS", "EVENEMENT");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final JdbcTemplate jdbc;
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;
    private final Clock clock;
    private final ObjectMapper objectMapper;
    @Value("${teachme.demo.enabled:false}")
    private boolean demoEnabled;

    @Transactional
    public Map<String, Object> getCommunity(Jwt identity, String kind, String search, String cursor, int requestedLimit) {
        Actor actor = requireStudent(identity);
        if (kind != null && !Set.of("election", "post", "publication").contains(kind)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type de contenu invalide.");
        }
        if (search != null && search.length() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Recherche trop longue.");
        SchoolClass schoolClass = schoolClasses.findById(actor.classId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Classe introuvable."));
        jdbc.queryForObject("SELECT id FROM school_classes WHERE id = ? FOR UPDATE", String.class, actor.classId());
        ensureGroups(actor.classId());
        settleExpiredElections(actor.classId());
        Map<UUID, AuthAuthorizationClient.UserSummary> people = classPeople(actor.classId());
        addIdentityPerson(identity, people);

        List<Map<String, Object>> groups = groupSummaries(actor.classId(), actor.userId(), schoolClass.getNom(), people);
        String currentGroupId = groups.stream()
                .filter(group -> Boolean.TRUE.equals(group.get("isMyGroup")))
                .map(group -> (String) group.get("id"))
                .findFirst().orElse(null);
        Map<String, Object> currentElection = currentGroupId == null
                ? null
                : openElectionForGroup(currentGroupId, actor.userId(), people);

        List<Map<String, Object>> feed = new ArrayList<>();
        feed.addAll(postFeed(actor.classId(), actor.userId(), people));
        feed.addAll(publicationFeed(actor.classId(), actor.userId(), people, false));
        feed.addAll(electionFeed(actor.classId(), currentGroupId, actor.userId(), people));
        return linked(
                "community", linked(
                        "classeNom", schoolClass.getNom(),
                        "currentGroupId", currentGroupId,
                        "groups", groups,
                        "currentElection", currentElection,
                        "feed", paginate(filterFeed(feed, kind, search), cursor, requestedLimit)
                )
        );
    }

    @Transactional
    public void createPost(Jwt identity, String groupId, String content) {
        Actor actor = requireStudent(identity);
        String value = requiredText(content, 2, 2000, "Écrivez au moins 2 caractères.");
        GroupRow group = findGroup(groupId, actor.classId());
        if (group == null) throw notFound("Groupe de classe introuvable.");
        if (!actor.userId().equals(group.delegateId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le délégué élu de ce groupe peut publier dans le fil.");
        }
        String postId = "post-" + UUID.randomUUID();
        jdbc.update("INSERT INTO community_posts(id, group_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
                postId, groupId, actor.userId(), value, clock.instant());
        audit.record(actor.userId(), "COMMUNITY_POST_CREATED", "community_post", postId, groupId);
    }

    @Transactional
    public void createComment(Jwt identity, String postId, String content) {
        Actor actor = requireStudent(identity);
        String value = requiredText(content, 1, 500, "Écrivez un commentaire.");
        if (publicationVisible(postId, actor.classId())) {
            String commentId = "comment-" + UUID.randomUUID();
            jdbc.update("INSERT INTO global_publication_comments(id, publication_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
                    commentId, postId, actor.userId(), value, clock.instant());
            audit.record(actor.userId(), "COMMUNITY_COMMENT_CREATED", "publication_comment", commentId, postId);
            return;
        }
        Integer visible = jdbc.queryForObject(
                "SELECT count(*) FROM community_posts p JOIN community_groups g ON g.id = p.group_id WHERE p.id = ? AND g.class_id = ?",
                Integer.class, postId, actor.classId());
        if (visible == null || visible == 0) throw notFound("Publication de cette classe introuvable.");
        String commentId = "comment-" + UUID.randomUUID();
        jdbc.update("INSERT INTO community_post_comments(id, post_id, author_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
                commentId, postId, actor.userId(), value, clock.instant());
        audit.record(actor.userId(), "COMMUNITY_COMMENT_CREATED", "community_comment", commentId, postId);
    }

    @Transactional
    public boolean toggleLike(Jwt identity, String publicationId) {
        Actor actor = requireStudent(identity);
        if (publicationVisible(publicationId, actor.classId())) {
            return toggle("global_publication_likes", "publication_id", publicationId, actor.userId());
        }
        Integer visible = jdbc.queryForObject(
                "SELECT count(*) FROM community_posts p JOIN community_groups g ON g.id = p.group_id WHERE p.id = ? AND g.class_id = ?",
                Integer.class, publicationId, actor.classId());
        if (visible == null || visible == 0) throw notFound("Publication de cette classe introuvable.");
        return toggle("community_post_likes", "post_id", publicationId, actor.userId());
    }

    @Transactional
    public Map<String, Object> castDelegateVote(Jwt identity, String electionId, UUID candidateId) {
        Actor actor = requireStudent(identity);
        List<ElectionRow> rows = jdbc.query(
                "SELECT e.id, e.group_id, e.started_at, e.closes_at, e.status, e.winner_id FROM delegate_elections e JOIN community_groups g ON g.id = e.group_id WHERE e.id = ? AND g.class_id = ? FOR UPDATE",
                (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"), rs.getTimestamp("started_at").toInstant(),
                        rs.getTimestamp("closes_at").toInstant(), rs.getString("status"), rs.getObject("winner_id", UUID.class)),
                electionId, actor.classId());
        if (rows.isEmpty()) throw notFound("Scrutin de cette classe introuvable.");
        ElectionRow election = rows.getFirst();
        settleElection(election);
        ElectionRow refreshed = electionById(electionId);
        if (!"OUVERTE".equals(refreshed.status())) {
            return linked("accepted", false, "status", refreshed.status());
        }
        Integer member = jdbc.queryForObject("SELECT count(*) FROM community_group_members WHERE group_id = ? AND user_id = ?",
                Integer.class, election.groupId(), actor.userId());
        if (member == null || member == 0) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seuls les membres de ce groupe peuvent voter à cette élection.");
        Integer historicalVote = jdbc.queryForObject("SELECT count(*) FROM delegate_election_historical_voters WHERE election_id = ? AND user_id = ?",
                Integer.class, electionId, actor.userId());
        if (historicalVote != null && historicalVote > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Votre bulletin a déjà été enregistré.");
        }
        Integer candidate = jdbc.queryForObject("SELECT count(*) FROM delegate_election_candidates WHERE election_id = ? AND user_id = ?",
                Integer.class, electionId, candidateId);
        if (candidate == null || candidate == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce candidat ne figure pas sur le bulletin.");
        try {
            jdbc.update("INSERT INTO delegate_election_votes(election_id, voter_id, candidate_id, voted_at) VALUES (?, ?, ?, ?)",
                    electionId, actor.userId(), candidateId, clock.instant());
        } catch (org.springframework.dao.DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Votre bulletin a déjà été enregistré.");
        }
        audit.record(actor.userId(), "DELEGATE_VOTE_RECORDED", "delegate_election", electionId, "");
        return linked("accepted", true, "status", "OUVERTE");
    }

    @Transactional
    public Map<String, Object> answerQuiz(Jwt identity, String publicationId, int optionIndex) {
        Actor actor = requireStudent(identity);
        PublicationRow publication = findVisiblePublication(publicationId, actor.classId());
        if (!Set.of("QUIZ", "CONCOURS").contains(publication.type())) throw notFound("Quiz introuvable.");
        List<String> options = quizOptions(publicationId);
        if (optionIndex < 0 || optionIndex >= options.size()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La réponse sélectionnée est invalide.");
        try {
            jdbc.update("INSERT INTO global_publication_quiz_responses(publication_id, user_id, option_index, answered_at) VALUES (?, ?, ?, ?)",
                    publicationId, actor.userId(), optionIndex, clock.instant());
        } catch (org.springframework.dao.DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Votre réponse à ce quiz a déjà été enregistrée.");
        }
        audit.record(actor.userId(), "COMMUNITY_QUIZ_ANSWERED", "global_publication", publicationId, "");
        Map<UUID, AuthAuthorizationClient.UserSummary> people = publicationPeople(actor.classId(), publication.authorId());
        addIdentityPerson(identity, people);
        return linked("publication", publicationView(publication, actor.userId(), people, false));
    }

    @Transactional
    public Map<String, Object> participateInEvent(Jwt identity, String publicationId) {
        Actor actor = requireStudent(identity);
        PublicationRow publication = findVisiblePublication(publicationId, actor.classId());
        if (!"EVENEMENT".equals(publication.type())) throw notFound("Événement introuvable.");
        int inserted = jdbc.update("INSERT INTO global_publication_event_participants(publication_id, user_id, registered_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                publicationId, actor.userId(), clock.instant());
        if (inserted > 0) audit.record(actor.userId(), "COMMUNITY_EVENT_JOINED", "global_publication", publicationId, "");
        Map<UUID, AuthAuthorizationClient.UserSummary> people = publicationPeople(actor.classId(), publication.authorId());
        addIdentityPerson(identity, people);
        return linked("publication", publicationView(publication, actor.userId(), people, false));
    }

    @Transactional
    public Map<String, Object> createProposal(Map<String, Object> request) {
        String fullName = requiredText(text(request, "nomComplet"), 2, 80, "Nom complet requis.");
        String email = requiredText(text(request, "email"), 3, 254, "Adresse email invalide.").toLowerCase();
        String title = requiredText(text(request, "titre"), 5, 120, "Donnez un titre à votre proposition.");
        String type = requiredEnum(text(request, "type"), PROPOSAL_TYPES, "Type de proposition invalide.");
        String format = requiredEnum(text(request, "format"), FORMATS, "Format invalide.");
        String description = requiredText(text(request, "description"), 20, 1200, "Décrivez votre idée en au moins 20 caractères.");
        if (!EMAIL.matcher(email).matches()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Adresse email invalide.");
        if (!Boolean.TRUE.equals(request.get("engagementBenevole")) || !Boolean.TRUE.equals(request.get("consentementCoordonnees"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les consentements demandés sont obligatoires.");
        }
        String id = "event-proposal-" + UUID.randomUUID();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO event_proposals(id, full_name, email, organization, title, proposal_type, format, venue,
                    desired_period, description, volunteer_commitment, contact_consent, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, TRUE, ?)
                """, id, fullName, email, optionalText(request, "organisation", 100), title, type, format,
                optionalText(request, "lieu", 100), optionalText(request, "periodeSouhaitee", 80), description, now);
        return linked("proposal", proposalView(id));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listProposals(Jwt identity) {
        requireSuperadmin(identity);
        List<String> ids = jdbc.query("SELECT id FROM event_proposals ORDER BY created_at DESC LIMIT 100",
                (rs, row) -> rs.getString(1));
        return linked("proposals", ids.stream().map(this::proposalView).toList());
    }

    @Transactional
    public Map<String, Object> demoElections(Jwt identity) {
        requireSuperadmin(identity);
        if (!demoEnabled) return linked("enabled", false, "elections", List.of());
        List<ElectionRow> expired = jdbc.query("""
                SELECT e.id, e.group_id, e.started_at, e.closes_at, e.status, e.winner_id
                FROM delegate_elections e WHERE e.status = 'OUVERTE' AND e.closes_at <= ? FOR UPDATE
                """, (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"),
                rs.getTimestamp("started_at").toInstant(), rs.getTimestamp("closes_at").toInstant(),
                rs.getString("status"), rs.getObject("winner_id", UUID.class)), clock.instant());
        expired.forEach(this::settleElection);
        List<DemoElectionRow> rows = demoElectionRows(null);
        Map<UUID, AuthAuthorizationClient.UserSummary> people = demoElectionPeople(rows);
        return linked("enabled", true, "elections", rows.stream().map(row -> demoElectionView(row, people)).toList());
    }

    @Transactional
    public Map<String, Object> closeDemoElection(Jwt identity, String electionId) {
        requireSuperadmin(identity);
        if (!demoEnabled) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les commandes de démonstration sont désactivées.");
        }
        List<ElectionRow> locked = jdbc.query("""
                SELECT e.id, e.group_id, e.started_at, e.closes_at, e.status, e.winner_id
                FROM delegate_elections e WHERE e.id = ? FOR UPDATE
                """, (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"),
                rs.getTimestamp("started_at").toInstant(), rs.getTimestamp("closes_at").toInstant(),
                rs.getString("status"), rs.getObject("winner_id", UUID.class)), electionId);
        if (locked.isEmpty()) throw notFound("Élection introuvable.");
        ElectionRow election = locked.getFirst();
        if (!"OUVERTE".equals(election.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cette élection est déjà clôturée.");
        }
        Instant now = clock.instant();
        jdbc.update("UPDATE delegate_elections SET closes_at = ? WHERE id = ?", now, electionId);
        settleElection(new ElectionRow(election.id(), election.groupId(), election.startedAt(), now, election.status(), election.winnerId()));
        UUID actorId = userId(identity);
        audit.record(actorId, "DEMO_ELECTION_CLOSED", "delegate_election", electionId, "");
        DemoElectionRow result = demoElectionRows(electionId).getFirst();
        Map<UUID, AuthAuthorizationClient.UserSummary> people = demoElectionPeople(List.of(result));
        return linked("election", demoElectionView(result, people));
    }

    @Transactional
    public Map<String, Object> createPublication(Jwt identity, Map<String, Object> request) {
        Actor actor = requireSuperadmin(identity);
        String type = requiredEnum(text(request, "type"), PUBLICATION_TYPES, "Type de publication invalide.");
        String title = requiredText(text(request, "titre"), 4, 120, "Titre trop court.");
        String content = requiredText(text(request, "contenu"), 10, 4000, "Le contenu doit contenir au moins 10 caractères.");
        String classId = optionalText(request, "classeId", 64);
        if (classId != null && !schoolClasses.existsById(classId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable pour cette actualité.");
        String imageKey = optionalText(request, "imageKey", 24);
        if (imageKey != null && !Set.of("COLLABORATION", "ORIENTATION").contains(imageKey)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image invalide.");
        String videoId = optionalText(request, "videoId", 11);
        if (videoId != null && !videoId.matches("[A-Za-z0-9_-]{11}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identifiant YouTube invalide.");
        List<String> options = stringList(request.get("quizOptions"));
        Integer correctIndex = integer(request.get("quizCorrectIndex"));
        if (Set.of("QUIZ", "CONCOURS").contains(type)
                && (options.size() < 2 || options.size() > 6 || correctIndex == null || correctIndex < 0 || correctIndex >= options.size())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Un quiz doit proposer au moins deux réponses et une bonne réponse valide.");
        }
        Instant eventStartsAt = parseInstant(request.get("eventStartsAt"), "Date d’événement invalide.");
        String eventFormat = optionalText(request, "eventFormat", 16);
        if (eventFormat != null && !FORMATS.contains(eventFormat)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format d’événement invalide.");
        String eventLieu = optionalText(request, "eventLieu", 120);
        String id = "publication-" + UUID.randomUUID();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO global_publications(id, type, class_id, title, content, author_id, created_at, image_key,
                    video_id, event_starts_at, event_format, event_lieu, quiz_correct_index)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, type, classId, title, content, actor.userId(), now, imageKey, videoId,
                eventStartsAt, eventFormat, eventLieu, correctIndex);
        for (int index = 0; index < options.size(); index++) {
            String option = requiredText(options.get(index), 1, 160, "Option de quiz invalide.");
            jdbc.update("INSERT INTO global_publication_quiz_options(publication_id, position, option_text) VALUES (?, ?, ?)", id, index, option);
        }
        audit.record(actor.userId(), "PUBLICATION_CREATED", "global_publication", id, type);
        return linked("publication", publicationView(findPublication(id), actor.userId(), publicationPeople(classId, actor.userId()), true));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listPublications(Jwt identity) {
        Actor actor = requireSuperadmin(identity);
        List<PublicationRow> publications = jdbc.query("SELECT * FROM global_publications ORDER BY created_at DESC LIMIT 200", this::publicationRow);
        Map<UUID, AuthAuthorizationClient.UserSummary> people = publicationPeople(null, publications.stream().map(PublicationRow::authorId).toArray(UUID[]::new));
        addIdentityPerson(identity, people);
        return linked("publications", publications.stream().map(publication -> publicationView(publication, actor.userId(), people, true)).toList());
    }

    @Transactional
    public Map<String, Object> publishProposal(Jwt identity, String proposalId) {
        Actor actor = requireSuperadmin(identity);
        List<Map<String, Object>> rows = jdbc.query("SELECT * FROM event_proposals WHERE id = ? FOR UPDATE", (rs, row) -> {
            Map<String, Object> result = linked("id", rs.getString("id"), "titre", rs.getString("title"),
                    "description", rs.getString("description"), "format", rs.getString("format"),
                    "lieu", rs.getString("venue"), "periode", rs.getString("desired_period"),
                    "publishedId", rs.getString("published_publication_id"));
            return result;
        }, proposalId);
        if (rows.isEmpty()) throw notFound("Proposition d’événement introuvable.");
        Map<String, Object> proposal = rows.getFirst();
        if (proposal.get("publishedId") != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette proposition a déjà été publiée.");
        String publicationId = "publication-" + UUID.randomUUID();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO global_publications(id, type, title, content, author_id, created_at, event_format, event_lieu, event_period)
                VALUES (?, 'EVENEMENT', ?, ?, ?, ?, ?, ?, ?)
                """, publicationId, proposal.get("titre"), proposal.get("description"), actor.userId(), now,
                proposal.get("format"), proposal.get("lieu"), proposal.get("periode"));
        jdbc.update("UPDATE event_proposals SET published_at = ?, published_publication_id = ? WHERE id = ?", now, publicationId, proposalId);
        audit.record(actor.userId(), "EVENT_PROPOSAL_PUBLISHED", "event_proposal", proposalId, publicationId);
        return linked("publication", publicationView(findPublication(publicationId), actor.userId(), publicationPeople(null, actor.userId()), true));
    }

    private Actor requireStudent(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé avant cette action.");
        if ("SUPERADMIN".equals(access.role())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette action est réservée aux élèves rattachés à une classe.");
        StudentProfile profile = profiles.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Un profil élève rattaché à une classe est requis."));
        return new Actor(userId, profile.getClassId());
    }

    private Actor requireSuperadmin(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Réservé au superadmin de l’ONG.");
        }
        return new Actor(userId, null);
    }

    private void ensureGroups(String classId) {
        List<StudentProfile> roster = profiles.findAllByClassId(classId).stream()
                .sorted(Comparator.comparing(StudentProfile::getCreatedAt).thenComparing(StudentProfile::getUserId))
                .toList();
        List<AuthAuthorizationClient.UserSummary> summaries = new ArrayList<>();
        for (int start = 0; start < roster.size(); start += 100) {
            List<UUID> batch = roster.subList(start, Math.min(start + 100, roster.size())).stream().map(StudentProfile::getUserId).toList();
            summaries.addAll(authorization.userSummaries(batch));
        }
        Set<UUID> validStudents = summaries.stream()
                .filter(user -> "VALIDE".equals(user.status()) && !"SUPERADMIN".equals(user.role()))
                .map(AuthAuthorizationClient.UserSummary::userId)
                .collect(Collectors.toSet());
        List<StudentProfile> eligible = roster.stream().filter(profile -> validStudents.contains(profile.getUserId())).toList();
        List<GroupRow> groups = jdbc.query("SELECT id, ordinal, delegate_id FROM community_groups WHERE class_id = ? ORDER BY ordinal",
                (rs, row) -> new GroupRow(rs.getString("id"), rs.getInt("ordinal"), rs.getObject("delegate_id", UUID.class)), classId);
        Set<UUID> assigned = new java.util.HashSet<>(jdbc.query("SELECT user_id FROM community_group_members WHERE group_id IN (SELECT id FROM community_groups WHERE class_id = ?)",
                (rs, row) -> rs.getObject(1, UUID.class), classId));
        Instant now = clock.instant();
        for (StudentProfile student : eligible) {
            if (assigned.contains(student.getUserId())) continue;
            GroupRow target = groups.stream().filter(group -> groupMemberCount(group.id()) < GROUP_CAPACITY).findFirst().orElse(null);
            if (target == null) {
                int ordinal = groups.stream().mapToInt(GroupRow::ordinal).max().orElse(0) + 1;
                String id = "group-" + UUID.randomUUID();
                jdbc.update("INSERT INTO community_groups(id, class_id, ordinal, created_at) VALUES (?, ?, ?, ?)", id, classId, ordinal, student.getCreatedAt());
                target = new GroupRow(id, ordinal, null);
                groups.add(target);
            }
            jdbc.update("INSERT INTO community_group_members(group_id, user_id, joined_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                    target.id(), student.getUserId(), student.getCreatedAt());
            assigned.add(student.getUserId());
            if (groupMemberCount(target.id()) == GROUP_CAPACITY) createElectionIfMissing(target.id(), now);
        }
        for (GroupRow group : groups) {
            if (groupMemberCount(group.id()) == GROUP_CAPACITY) createElectionIfMissing(group.id(), now);
        }
    }

    private void createElectionIfMissing(String groupId, Instant now) {
        Integer existing = jdbc.queryForObject("SELECT count(*) FROM delegate_elections WHERE group_id = ?", Integer.class, groupId);
        if (existing != null && existing > 0) return;
        List<UUID> members = jdbc.query("SELECT user_id FROM community_group_members WHERE group_id = ? ORDER BY joined_at, user_id",
                (rs, row) -> rs.getObject(1, UUID.class), groupId);
        if (members.size() != GROUP_CAPACITY) return;
        String electionId = "election-" + UUID.randomUUID();
        jdbc.update("INSERT INTO delegate_elections(id, group_id, started_at, closes_at, status) VALUES (?, ?, ?, ?, 'OUVERTE')",
                electionId, groupId, now, now.plus(ELECTION_DURATION));
        for (UUID member : members) {
            jdbc.update("INSERT INTO delegate_election_candidates(election_id, user_id) VALUES (?, ?)", electionId, member);
        }
    }

    private void settleExpiredElections(String classId) {
        List<ElectionRow> expired = jdbc.query("""
                SELECT e.id, e.group_id, e.started_at, e.closes_at, e.status, e.winner_id
                FROM delegate_elections e JOIN community_groups g ON g.id = e.group_id
                WHERE g.class_id = ? AND e.status = 'OUVERTE' AND e.closes_at <= ? FOR UPDATE
                """, (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"), rs.getTimestamp("started_at").toInstant(),
                rs.getTimestamp("closes_at").toInstant(), rs.getString("status"), rs.getObject("winner_id", UUID.class)), classId, clock.instant());
        expired.forEach(this::settleElection);
    }

    private List<DemoElectionRow> demoElectionRows(String electionId) {
        String query = """
                SELECT e.id, c.nom AS class_name, g.ordinal, count(m.user_id) AS member_count,
                    e.status, e.closes_at, e.winner_id
                FROM delegate_elections e
                JOIN community_groups g ON g.id = e.group_id
                JOIN school_classes c ON c.id = g.class_id
                LEFT JOIN community_group_members m ON m.group_id = g.id
                """ + (electionId == null ? "" : "WHERE e.id = ? ") + """
                GROUP BY e.id, e.started_at, c.nom, g.ordinal, e.status, e.closes_at, e.winner_id
                ORDER BY e.started_at DESC, e.id DESC
                """;
        org.springframework.jdbc.core.RowMapper<DemoElectionRow> mapper = (rs, row) -> new DemoElectionRow(
                rs.getString("id"), rs.getString("class_name"), rs.getInt("ordinal"), rs.getInt("member_count"),
                rs.getString("status"), rs.getTimestamp("closes_at").toInstant(), rs.getObject("winner_id", UUID.class));
        return electionId == null ? jdbc.query(query, mapper) : jdbc.query(query, mapper, electionId);
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> demoElectionPeople(List<DemoElectionRow> rows) {
        List<UUID> winnerIds = rows.stream().map(DemoElectionRow::winnerId).filter(Objects::nonNull).distinct().toList();
        return authorization.userSummaries(winnerIds).stream()
                .collect(Collectors.toMap(AuthAuthorizationClient.UserSummary::userId, user -> user));
    }

    private Map<String, Object> demoElectionView(
            DemoElectionRow election,
            Map<UUID, AuthAuthorizationClient.UserSummary> people
    ) {
        AuthAuthorizationClient.UserSummary winner = people.get(election.winnerId());
        return linked("id", election.id(), "className", election.className(), "groupOrdinal", election.groupOrdinal(),
                "memberCount", election.memberCount(), "status", election.status(), "closesAt", election.closesAt().toString(),
                "winnerName", winner == null ? null : winner.nomComplet());
    }

    private void settleElection(ElectionRow election) {
        if (!"OUVERTE".equals(election.status()) || election.closesAt().isAfter(clock.instant())) return;
        List<UUID> candidates = jdbc.query("SELECT user_id FROM delegate_election_candidates WHERE election_id = ? ORDER BY user_id",
                (rs, row) -> rs.getObject(1, UUID.class), election.id());
        List<Map.Entry<UUID, Integer>> tallies = candidates.stream().map(candidate -> {
            Integer regularVotes = jdbc.queryForObject("SELECT count(*) FROM delegate_election_votes WHERE election_id = ? AND candidate_id = ?",
                    Integer.class, election.id(), candidate);
            Integer historicalVotes = jdbc.queryForObject("SELECT COALESCE((SELECT vote_count FROM delegate_election_historical_votes WHERE election_id = ? AND candidate_id = ?), 0)",
                    Integer.class, election.id(), candidate);
            return Map.entry(candidate, (regularVotes == null ? 0 : regularVotes) + historicalVotes);
        }).sorted(Map.Entry.<UUID, Integer>comparingByValue().reversed().thenComparing(Map.Entry::getKey)).toList();
        if (tallies.isEmpty() || (tallies.size() > 1 && Objects.equals(tallies.get(0).getValue(), tallies.get(1).getValue()))) {
            jdbc.update("UPDATE delegate_elections SET status = 'EGALITE', winner_id = NULL WHERE id = ? AND status = 'OUVERTE'", election.id());
            return;
        }
        UUID winner = tallies.getFirst().getKey();
        jdbc.update("UPDATE delegate_elections SET status = 'CLOTUREE', winner_id = ? WHERE id = ? AND status = 'OUVERTE'", winner, election.id());
        jdbc.update("UPDATE community_groups SET delegate_id = ? WHERE id = ?", winner, election.groupId());
    }

    private Map<String, Object> openElectionForGroup(String groupId, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        List<ElectionRow> rows = jdbc.query("SELECT id, group_id, started_at, closes_at, status, winner_id FROM delegate_elections WHERE group_id = ? AND status = 'OUVERTE' ORDER BY started_at DESC LIMIT 1",
                (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"), rs.getTimestamp("started_at").toInstant(),
                        rs.getTimestamp("closes_at").toInstant(), rs.getString("status"), rs.getObject("winner_id", UUID.class)), groupId);
        return rows.isEmpty() ? null : electionView(rows.getFirst(), null, actorId, people);
    }

    private List<Map<String, Object>> groupSummaries(String classId, UUID actorId, String className,
                                                       Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        List<GroupRow> groups = jdbc.query("SELECT id, ordinal, delegate_id FROM community_groups WHERE class_id = ? ORDER BY ordinal",
                (rs, row) -> new GroupRow(rs.getString("id"), rs.getInt("ordinal"), rs.getObject("delegate_id", UUID.class)), classId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (GroupRow group : groups) {
            Integer count = jdbc.queryForObject("SELECT count(*) FROM community_group_members WHERE group_id = ?", Integer.class, group.id());
            Integer mine = jdbc.queryForObject("SELECT count(*) FROM community_group_members WHERE group_id = ? AND user_id = ?", Integer.class, group.id(), actorId);
            result.add(linked("id", group.id(), "classeId", classId, "classeNom", className,
                    "ordinal", group.ordinal(), "memberCount", count == null ? 0 : count,
                    "isMyGroup", mine != null && mine > 0,
                    "delegate", group.delegateId() == null ? null : person(group.delegateId(), people)));
        }
        return result;
    }

    private List<Map<String, Object>> postFeed(String classId, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        List<PostRow> posts = jdbc.query("""
                SELECT p.id, p.group_id, g.ordinal, p.author_id, p.content, p.created_at
                FROM community_posts p JOIN community_groups g ON g.id = p.group_id
                WHERE g.class_id = ? ORDER BY p.created_at DESC
                """, (rs, row) -> new PostRow(rs.getString("id"), rs.getString("group_id"), rs.getInt("ordinal"),
                rs.getObject("author_id", UUID.class), rs.getString("content"), rs.getTimestamp("created_at").toInstant()), classId);
        List<Map<String, Object>> feed = new ArrayList<>();
        for (PostRow post : posts) {
            List<Map<String, Object>> comments = jdbc.query("SELECT id, author_id, content, created_at FROM community_post_comments WHERE post_id = ? ORDER BY created_at",
                    (rs, row) -> linked("id", rs.getString("id"), "authorId", rs.getObject("author_id", UUID.class),
                            "content", rs.getString("content"), "createdAt", rs.getTimestamp("created_at").toInstant().toString()), post.id());
            List<Map<String, Object>> visibleComments = comments.stream().map(comment -> {
                UUID authorId = (UUID) comment.remove("authorId");
                comment.put("author", person(authorId, people));
                return comment;
            }).toList();
            Integer likes = jdbc.queryForObject("SELECT count(*) FROM community_post_likes WHERE post_id = ?", Integer.class, post.id());
            Integer liked = jdbc.queryForObject("SELECT count(*) FROM community_post_likes WHERE post_id = ? AND user_id = ?",
                    Integer.class, post.id(), actorId);
            Map<String, Object> item = linked("id", post.id(), "groupId", post.groupId(), "groupOrdinal", post.ordinal(),
                    "author", person(post.authorId(), people), "content", post.content(), "likeCount", likes == null ? 0 : likes,
                    "likedByMe", liked != null && liked > 0, "comments", visibleComments, "createdAt", post.createdAt().toString());
            feed.add(feedItem(post.id(), post.createdAt(), "post", item));
        }
        return feed;
    }

    private List<Map<String, Object>> publicationFeed(String classId, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people, boolean admin) {
        List<PublicationRow> publications = jdbc.query("SELECT * FROM global_publications WHERE class_id IS NULL OR class_id = ? ORDER BY created_at DESC",
                this::publicationRow, classId);
        return publications.stream().map(publication -> feedItem(publication.id(), publication.createdAt(), "publication",
                publicationView(publication, actorId, people, admin))).toList();
    }

    private List<Map<String, Object>> electionFeed(String classId, String currentGroupId, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        List<ElectionRow> elections = jdbc.query("""
                SELECT e.id, e.group_id, e.started_at, e.closes_at, e.status, e.winner_id
                FROM delegate_elections e JOIN community_groups g ON g.id = e.group_id
                WHERE g.class_id = ? ORDER BY e.started_at DESC
                """, (rs, row) -> new ElectionRow(rs.getString("id"), rs.getString("group_id"), rs.getTimestamp("started_at").toInstant(),
                rs.getTimestamp("closes_at").toInstant(), rs.getString("status"), rs.getObject("winner_id", UUID.class)), classId);
        List<Map<String, Object>> feed = new ArrayList<>();
        for (ElectionRow election : elections) {
            if (Objects.equals(currentGroupId, election.groupId()) && "OUVERTE".equals(election.status())) continue;
            Integer ordinal = jdbc.queryForObject("SELECT ordinal FROM community_groups WHERE id = ?", Integer.class, election.groupId());
            Map<String, Object> item = electionView(election, ordinal, actorId, people);
            feed.add(feedItem(election.id(), election.startedAt(), "election", item));
        }
        return feed;
    }

    private Map<String, Object> electionView(ElectionRow election, Integer groupOrdinal, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        Integer ordinal = groupOrdinal == null ? jdbc.queryForObject("SELECT ordinal FROM community_groups WHERE id = ?", Integer.class, election.groupId()) : groupOrdinal;
        List<UUID> candidateIds = jdbc.query("SELECT user_id FROM delegate_election_candidates WHERE election_id = ? ORDER BY user_id",
                (rs, row) -> rs.getObject(1, UUID.class), election.id());
        Map<String, Integer> voteCounts = new LinkedHashMap<>();
        for (UUID candidate : candidateIds) {
            Integer regularCount = jdbc.queryForObject("SELECT count(*) FROM delegate_election_votes WHERE election_id = ? AND candidate_id = ?", Integer.class, election.id(), candidate);
            Integer historicalCount = jdbc.queryForObject("SELECT COALESCE((SELECT vote_count FROM delegate_election_historical_votes WHERE election_id = ? AND candidate_id = ?), 0)", Integer.class, election.id(), candidate);
            int value = (regularCount == null ? 0 : regularCount) + historicalCount;
            voteCounts.put(candidate.toString(), value);
        }
        Integer regularVoted = jdbc.queryForObject("SELECT count(*) FROM delegate_election_votes WHERE election_id = ? AND voter_id = ?",
                Integer.class, election.id(), actorId);
        Integer historicalVoted = jdbc.queryForObject("SELECT count(*) FROM delegate_election_historical_voters WHERE election_id = ? AND user_id = ?",
                Integer.class, election.id(), actorId);
        boolean hasVoted = (regularVoted != null && regularVoted > 0) || (historicalVoted != null && historicalVoted > 0);
        Map<String, Object> result = linked("id", election.id(), "groupId", election.groupId(), "groupOrdinal", ordinal,
                "startedAt", election.startedAt().toString(), "closesAt", election.closesAt().toString(), "status", election.status(),
                "candidates", candidateIds.stream().map(id -> person(id, people)).toList(), "hasVoted", hasVoted,
                "winner", election.winnerId() == null ? null : person(election.winnerId(), people));
        if (!"OUVERTE".equals(election.status())) result.put("voteCounts", voteCounts);
        return result;
    }


    private Map<String, Object> publicationView(PublicationRow publication, UUID actorId,
            Map<UUID, AuthAuthorizationClient.UserSummary> people, boolean canSeeResults) {
        List<Map<String, Object>> comments = jdbc.query("SELECT id, author_id, content, created_at FROM global_publication_comments WHERE publication_id = ? ORDER BY created_at",
                (rs, row) -> linked("id", rs.getString("id"), "author", person(rs.getObject("author_id", UUID.class), people),
                        "content", rs.getString("content"), "createdAt", rs.getTimestamp("created_at").toInstant().toString()), publication.id());
        Integer likes = jdbc.queryForObject("SELECT count(*) FROM global_publication_likes WHERE publication_id = ?", Integer.class, publication.id());
        Integer liked = jdbc.queryForObject("SELECT count(*) FROM global_publication_likes WHERE publication_id = ? AND user_id = ?", Integer.class, publication.id(), actorId);
        Map<String, Object> result = linked("id", publication.id(), "type", publication.type(), "classeId", publication.classId(),
                "classeNom", publication.classId() == null ? null : schoolClasses.findById(publication.classId()).map(SchoolClass::getNom).orElse(null),
                "titre", publication.title(), "contenu", publication.content(), "author", person(publication.authorId(), people),
                "createdAt", publication.createdAt().toString(), "imageKey", publication.imageKey(), "videoId", publication.videoId(),
                "eventStartsAt", publication.eventStartsAt() == null ? null : publication.eventStartsAt().toString(),
                "eventFormat", publication.eventFormat(), "eventLieu", publication.eventLieu(), "eventPeriod", publication.eventPeriod(),
                "likeCount", likes == null ? 0 : likes, "likedByMe", liked != null && liked > 0, "comments", comments);
        if ("EVENEMENT".equals(publication.type())) {
            Integer count = jdbc.queryForObject("SELECT count(*) FROM global_publication_event_participants WHERE publication_id = ?", Integer.class, publication.id());
            Integer registered = jdbc.queryForObject("SELECT count(*) FROM global_publication_event_participants WHERE publication_id = ? AND user_id = ?", Integer.class, publication.id(), actorId);
            result.put("eventParticipantCount", count == null ? 0 : count);
            result.put("isRegisteredForEvent", registered != null && registered > 0);
        }
        List<String> options = quizOptions(publication.id());
        if (!options.isEmpty()) {
            List<Integer> counts = new ArrayList<>();
            for (int index = 0; index < options.size(); index++) {
                Integer count = jdbc.queryForObject("SELECT count(*) FROM global_publication_quiz_responses WHERE publication_id = ? AND option_index = ?", Integer.class, publication.id(), index);
                counts.add(count == null ? 0 : count);
            }
            Integer responseCount = jdbc.queryForObject("SELECT count(*) FROM global_publication_quiz_responses WHERE publication_id = ?", Integer.class, publication.id());
            List<Integer> ownAnswers = jdbc.query("SELECT option_index FROM global_publication_quiz_responses WHERE publication_id = ? AND user_id = ?",
                    (rs, row) -> rs.getInt(1), publication.id(), actorId);
            Map<String, Object> quiz = linked("options", options, "responseCount", responseCount == null ? 0 : responseCount);
            if (!ownAnswers.isEmpty()) quiz.put("myAnswerIndex", ownAnswers.getFirst());
            if (canSeeResults || !ownAnswers.isEmpty()) {
                quiz.put("correctAnswerIndex", publication.quizCorrectIndex());
                quiz.put("responseCounts", counts);
            }
            result.put("quiz", quiz);
        }
        if ("CONCOURS".equals(publication.type())) {
            List<Map<String, Object>> scores = jdbc.query("""
                    SELECT g.ordinal, count(*) FILTER (WHERE r.option_index = ?) AS score
                    FROM community_groups g
                    JOIN community_group_members m ON m.group_id = g.id
                    LEFT JOIN global_publication_quiz_responses r ON r.user_id = m.user_id AND r.publication_id = ?
                    WHERE g.class_id = ? GROUP BY g.ordinal ORDER BY g.ordinal
                    """, (rs, row) -> linked("ordinal", rs.getInt("ordinal"), "score", rs.getInt("score")),
                    publication.quizCorrectIndex() == null ? -1 : publication.quizCorrectIndex(), publication.id(), publication.classId());
            result.put("contestGroupScores", scores);
        }
        return result;
    }

    private Map<String, Object> proposalView(String id) {
        return jdbc.query("SELECT * FROM event_proposals WHERE id = ?", rs -> {
            if (!rs.next()) throw notFound("Proposition d’événement introuvable.");
            return linked("id", rs.getString("id"), "nomComplet", rs.getString("full_name"), "email", rs.getString("email"),
                    "organisation", rs.getString("organization"), "titre", rs.getString("title"), "type", rs.getString("proposal_type"),
                    "format", rs.getString("format"), "lieu", rs.getString("venue"), "periodeSouhaitee", rs.getString("desired_period"),
                    "description", rs.getString("description"), "engagementBenevole", rs.getBoolean("volunteer_commitment"),
                    "consentementCoordonnees", rs.getBoolean("contact_consent"), "createdAt", rs.getTimestamp("created_at").toInstant().toString(),
                    "publishedAt", rs.getTimestamp("published_at") == null ? null : rs.getTimestamp("published_at").toInstant().toString(),
                    "publishedPublicationId", rs.getString("published_publication_id"));
        }, id);
    }

    private PublicationRow findVisiblePublication(String id, String classId) {
        List<PublicationRow> rows = jdbc.query("SELECT * FROM global_publications WHERE id = ? AND (class_id IS NULL OR class_id = ?)", this::publicationRow, id, classId);
        return rows.stream().findFirst().orElseThrow(() -> notFound("Publication introuvable."));
    }

    private boolean publicationVisible(String id, String classId) {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM global_publications WHERE id = ? AND (class_id IS NULL OR class_id = ?)", Integer.class, id, classId);
        return count != null && count > 0;
    }

    private PublicationRow findPublication(String id) {
        List<PublicationRow> rows = jdbc.query("SELECT * FROM global_publications WHERE id = ?", this::publicationRow, id);
        return rows.stream().findFirst().orElseThrow(() -> notFound("Publication introuvable."));
    }

    private PublicationRow publicationRow(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new PublicationRow(rs.getString("id"), rs.getString("type"), rs.getString("class_id"), rs.getString("title"),
                rs.getString("content"), rs.getObject("author_id", UUID.class), rs.getTimestamp("created_at").toInstant(),
                rs.getString("image_key"), rs.getString("video_id"),
                rs.getTimestamp("event_starts_at") == null ? null : rs.getTimestamp("event_starts_at").toInstant(),
                rs.getString("event_format"), rs.getString("event_lieu"), rs.getString("event_period"),
                (Integer) rs.getObject("quiz_correct_index"));
    }

    private List<String> quizOptions(String publicationId) {
        return jdbc.query("SELECT option_text FROM global_publication_quiz_options WHERE publication_id = ? ORDER BY position",
                (rs, row) -> rs.getString(1), publicationId);
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> classPeople(String classId) {
        List<UUID> ids = profiles.findAllByClassId(classId).stream().map(StudentProfile::getUserId).toList();
        return people(ids);
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> publicationPeople(String classId, UUID... extra) {
        List<UUID> ids = new ArrayList<>();
        if (classId != null) ids.addAll(profiles.findAllByClassId(classId).stream().map(StudentProfile::getUserId).toList());
        ids.addAll(List.of(extra));
        return people(ids);
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> people(Collection<UUID> ids) {
        Map<UUID, AuthAuthorizationClient.UserSummary> result = new HashMap<>();
        List<UUID> unique = ids.stream().filter(Objects::nonNull).distinct().toList();
        for (int start = 0; start < unique.size(); start += 100) {
            List<UUID> batch = unique.subList(start, Math.min(start + 100, unique.size()));
            authorization.userSummaries(batch).forEach(user -> result.put(user.userId(), user));
        }
        return result;
    }

    private void addIdentityPerson(Jwt identity, Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        UUID id = userId(identity);
        people.putIfAbsent(id, new AuthAuthorizationClient.UserSummary(id, identity.getClaimAsString("name"),
                identity.getClaimAsString("identifiant"), identity.getClaimAsString("role"), identity.getClaimAsString("status")));
    }

    private Map<String, Object> person(UUID id, Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        AuthAuthorizationClient.UserSummary user = people.get(id);
        String name = user == null || user.nomComplet() == null ? "Étudiant" : user.nomComplet();
        return linked("id", id.toString(), "nomComplet", name, "avatarId", Math.floorMod(id.hashCode(), 24));
    }

    private ElectionRow electionById(String id) {
        return jdbc.query("SELECT id, group_id, started_at, closes_at, status, winner_id FROM delegate_elections WHERE id = ?",
                rs -> rs.next() ? new ElectionRow(rs.getString("id"), rs.getString("group_id"), rs.getTimestamp("started_at").toInstant(),
                        rs.getTimestamp("closes_at").toInstant(), rs.getString("status"), rs.getObject("winner_id", UUID.class)) : null, id);
    }

    private GroupRow findGroup(String id, String classId) {
        List<GroupRow> rows = jdbc.query("SELECT id, ordinal, delegate_id FROM community_groups WHERE id = ? AND class_id = ?",
                (rs, row) -> new GroupRow(rs.getString("id"), rs.getInt("ordinal"), rs.getObject("delegate_id", UUID.class)), id, classId);
        return rows.isEmpty() ? null : rows.getFirst();
    }

    private int groupMemberCount(String groupId) {
        Integer count = jdbc.queryForObject("SELECT count(*) FROM community_group_members WHERE group_id = ?", Integer.class, groupId);
        return count == null ? 0 : count;
    }

    private boolean toggle(String table, String keyColumn, String id, UUID userId) {
        Integer exists = jdbc.queryForObject("SELECT count(*) FROM " + table + " WHERE " + keyColumn + " = ? AND user_id = ?", Integer.class, id, userId);
        if (exists != null && exists > 0) {
            jdbc.update("DELETE FROM " + table + " WHERE " + keyColumn + " = ? AND user_id = ?", id, userId);
            return false;
        }
        jdbc.update("INSERT INTO " + table + "(" + keyColumn + ", user_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", id, userId, clock.instant());
        return true;
    }

    private List<Map<String, Object>> filterFeed(List<Map<String, Object>> feed, String kind, String search) {
        String normalized = search == null ? "" : search.trim().toLowerCase(java.util.Locale.forLanguageTag("fr"));
        return feed.stream()
                .filter(item -> kind == null || kind.equals(item.get("kind")))
                .filter(item -> normalized.isEmpty() || feedText(item).contains(normalized))
                .sorted(Comparator.comparing((Map<String, Object> item) -> (String) item.get("createdAt")).reversed()
                        .thenComparing(item -> (String) item.get("id"), Comparator.reverseOrder()))
                .toList();
    }

    @SuppressWarnings("unchecked")
    private String feedText(Map<String, Object> item) {
        Object raw = item.get("item");
        if (!(raw instanceof Map<?, ?> map)) return "";
        if ("election".equals(item.get("kind"))) {
            Object ordinal = map.get("groupOrdinal");
            Object winner = map.get("winner");
            return ("groupe " + ordinal + " " + (winner instanceof Map<?, ?> person ? person.get("nomComplet") : "")).toLowerCase(java.util.Locale.forLanguageTag("fr"));
        }
        return (Objects.toString(map.get("content"), "") + " " + Objects.toString(map.get("titre"), ""))
                .toLowerCase(java.util.Locale.forLanguageTag("fr"));
    }

    private Map<String, Object> paginate(List<Map<String, Object>> sorted, String cursor, int requestedLimit) {
        int limit = Math.max(1, Math.min(100, requestedLimit));
        CursorPosition position = cursor == null || cursor.isBlank() ? null : decodeCursor(cursor);
        List<Map<String, Object>> after = position == null ? sorted : sorted.stream().filter(item -> {
            String createdAt = (String) item.get("createdAt");
            String id = (String) item.get("id");
            return createdAt.compareTo(position.createdAt()) < 0 || (createdAt.equals(position.createdAt()) && id.compareTo(position.id()) < 0);
        }).toList();
        List<Map<String, Object>> items = after.stream().limit(limit).toList();
        boolean more = after.size() > limit;
        Map<String, Object> result = linked("items", items, "hasMore", more, "totalCount", sorted.size(), "nextCursor", null);
        if (more && !items.isEmpty()) {
            Map<String, Object> last = items.getLast();
            result.put("nextCursor", encodeCursor(new CursorPosition((String) last.get("id"), (String) last.get("createdAt"))));
        }
        return result;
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
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Curseur de pagination invalide.");
        }
    }

    private String encodeCursor(CursorPosition position) {
        try {
            return Base64.getUrlEncoder().withoutPadding().encodeToString(objectMapper.writeValueAsString(position).getBytes(StandardCharsets.UTF_8));
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de créer le curseur.", exception);
        }
    }

    private Map<String, Object> feedItem(String id, Instant createdAt, String kind, Map<String, Object> item) {
        return linked("id", id, "createdAt", createdAt.toString(), "kind", kind, "item", item);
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

    private static String optionalText(Map<String, Object> request, String key, int maxLength) {
        String value = text(request, key);
        if (value == null || value.isBlank()) return null;
        if (value.length() > maxLength) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, key + " est trop long.");
        return value;
    }

    private static String requiredText(String value, int min, int max, String message) {
        if (value == null || value.trim().length() < min || value.trim().length() > max) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        return value.trim();
    }

    private static String requiredEnum(String value, Set<String> allowed, String message) {
        if (value == null || !allowed.contains(value)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        return value;
    }

    private static List<String> stringList(Object value) {
        if (!(value instanceof List<?> list)) return List.of();
        return list.stream().map(Object::toString).map(String::trim).toList();
    }

    private static Integer integer(Object value) {
        if (value instanceof Number number) return number.intValue();
        if (value instanceof String text) {
            try { return Integer.valueOf(text); } catch (NumberFormatException ignored) { return null; }
        }
        return null;
    }

    private static Instant parseInstant(Object value, String message) {
        if (value == null) return null;
        try { return Instant.parse(value.toString()); }
        catch (RuntimeException exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    }

    private static UUID userId(Jwt identity) {
        try { return UUID.fromString(identity.getSubject()); }
        catch (RuntimeException exception) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide."); }
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private record Actor(UUID userId, String classId) { }
    private record GroupRow(String id, int ordinal, UUID delegateId) { }
    private record DemoElectionRow(String id, String className, int groupOrdinal, int memberCount, String status, Instant closesAt, UUID winnerId) { }
    private record PostRow(String id, String groupId, int ordinal, UUID authorId, String content, Instant createdAt) { }
    private record ElectionRow(String id, String groupId, Instant startedAt, Instant closesAt, String status, UUID winnerId) { }
    private record CursorPosition(String id, String createdAt) { }
    private record PublicationRow(String id, String type, String classId, String title, String content, UUID authorId,
            Instant createdAt, String imageKey, String videoId, Instant eventStartsAt, String eventFormat, String eventLieu,
            String eventPeriod, Integer quizCorrectIndex) { }
}