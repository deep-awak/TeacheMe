package com.teachme.education.service;

import com.teachme.education.domain.Course;
import com.teachme.education.domain.CourseAsset;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.CoursePageResponse;
import com.teachme.education.dto.CourseResponse;
import com.teachme.education.dto.CreateCourseRequest;
import com.teachme.education.dto.CourseAssetResponse;
import com.teachme.education.repository.CourseAssetRepository;
import com.teachme.education.repository.CourseRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.storage.EducationFileStorage;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseService {
    private final CourseRepository courses;
    private final SchoolClassRepository schoolClasses;
    private final StudentProfileRepository profiles;
    private final AuthAuthorizationClient authorization;
    private final CourseAssetRepository courseAssets;
    private final EducationFileStorage fileStorage;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public CoursePageResponse list(CourseQuery query, Jwt identity, boolean publicOnly) {
        UUID userId = identity == null ? null : UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = publicOnly || userId == null
                ? null
                : authorization.currentAuthorization(userId);
        String role = access == null ? null : access.role();
        if (!publicOnly && (access == null || !"VALIDE".equals(access.status()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour accéder aux cours.");
        }
        String userClassId = userId == null ? null : profiles.findById(userId).map(StudentProfile::getClassId).orElse(null);
        if (!publicOnly && !"SUPERADMIN".equals(role) && userClassId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Aucune classe n’est associée à ce compte.");
        }

        Map<String, SchoolClass> classesById = schoolClasses.findAll().stream()
                .collect(Collectors.toMap(SchoolClass::getId, Function.identity()));
        List<Course> candidates = courses.findAll().stream()
                .filter(course -> publicOnly ? course.isPublic() : true)
                .filter(course -> publicOnly || "SUPERADMIN".equals(role) || course.getClassId().equals(userClassId))
                .filter(course -> query.classeId() == null || course.getClassId().equals(query.classeId()))
                .toList();
        List<String> candidateIds = candidates.stream().map(Course::getId).toList();
        Map<String, List<CourseAssetResponse>> assetsByCourse = courseAssets
                .findAllByCourseIdInOrderByUploadedAtAsc(candidateIds)
                .stream()
                .collect(Collectors.groupingBy(
                        CourseAsset::getCourseId,
                        HashMap::new,
                        Collectors.mapping(CourseAssetResponse::from, Collectors.toList())
                ));
        List<CourseResponse> visible = candidates.stream()
                .map(course -> {
                    SchoolClass schoolClass = classesById.get(course.getClassId());
                    return schoolClass == null ? null : CourseResponse.from(
                            course, schoolClass, publicOnly, assetsByCourse.getOrDefault(course.getId(), List.of())
                    );
                })
                .filter(java.util.Objects::nonNull)
                .filter(course -> query.courseId() == null || course.id().equals(query.courseId()))
                .filter(course -> query.anneeScolaire() == null || course.anneeScolaire().equals(query.anneeScolaire()))
                .filter(course -> query.matiere() == null || course.matiere().equals(query.matiere()))
                .filter(course -> query.typeRessource() == null || course.typeRessource().equals(query.typeRessource()))
                .filter(course -> matchesSearch(course, query.search()))
                .sorted(Comparator.comparing(CourseResponse::createdAt).reversed()
                        .thenComparing(CourseResponse::id, Comparator.reverseOrder()))
                .toList();

        List<String> schoolYears = visible.stream().map(CourseResponse::anneeScolaire)
                .distinct().sorted(Comparator.reverseOrder()).toList();
        List<String> subjects = visible.stream().map(CourseResponse::matiere)
                .distinct().sorted(String.CASE_INSENSITIVE_ORDER).toList();
        int limit = Math.max(1, Math.min(100, query.limit() == null ? 20 : query.limit()));
        CursorPosition position = query.cursor() == null ? null : decodeCursor(query.cursor());
        List<CourseResponse> afterCursor = position == null ? visible : visible.stream()
                .filter(course -> course.createdAt().isBefore(position.createdAt())
                        || (course.createdAt().equals(position.createdAt()) && course.id().compareTo(position.id()) < 0))
                .toList();
        List<CourseResponse> page = afterCursor.stream().limit(limit + 1L).toList();
        boolean hasMore = page.size() > limit;
        List<CourseResponse> items = page.subList(0, Math.min(limit, page.size()));
        String nextCursor = hasMore && !items.isEmpty() ? encodeCursor(items.get(items.size() - 1)) : null;
        return new CoursePageResponse(items, nextCursor, hasMore, visible.size(), schoolYears, subjects);
    }

    @Transactional
    public CourseResponse create(Jwt identity, CreateCourseRequest request) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour créer un cours.");
        }
        String role = access.role();
        if (request.isPublicCourse() && !"SUPERADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le superadmin peut publier un cours public.");
        }
        String classId = request.classeId().trim();
        SchoolClass schoolClass = schoolClasses.findById(classId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable."));
        String userClassId = profiles.findById(userId).map(StudentProfile::getClassId).orElse(null);
        if (!"SUPERADMIN".equals(role) && !classId.equals(userClassId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne pouvez créer un cours que pour votre classe.");
        }
        String schoolYear = request.anneeScolaire() == null ? currentSchoolYear() : request.anneeScolaire();
        Course course = courses.save(Course.create(
                request.titre().trim(),
                request.matiere().trim(),
                schoolClass.getId(),
                schoolYear,
                request.typeRessource() == null ? "LECON" : request.typeRessource(),
                request.chapitre() == null ? null : request.chapitre().trim(),
                request.description().trim(),
                userId,
                identity.getClaimAsString("name"),
                request.isPublicCourse(),
                request.videoId(),
                request.videoCredit(),
                request.illustration()
        ));
        audit.record(userId, "COURSE_CREATED", "course", course.getId(), classId);
        return toResponse(course, schoolClass, false);
    }

    @Transactional
    public CourseResponse uploadAsset(Jwt identity, String courseId, String originalName, byte[] bytes) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le superadmin peut publier un média de cours.");
        }
        Course course = courses.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cours introuvable."));
        if (!course.isPublic()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les médias sont réservés aux cours publics.");
        }
        if (bytes == null || bytes.length == 0 || bytes.length > EducationFileStorage.MAX_COURSE_MEDIA_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Un média de cours public ne peut pas dépasser 50 Mo.");
        }
        EducationFileStorage.DetectedMedia detected = EducationFileStorage.detectMedia(bytes);
        if (detected == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formats acceptés : image PNG/JPEG/WebP, vidéo MP4/WebM ou PDF.");
        }

        UUID assetId = UUID.randomUUID();
        String storageKey = fileStorage.store(detected.folder(), assetId, detected.extension(), bytes);
        try {
            courseAssets.save(CourseAsset.create(
                    assetId, course.getId(), normalizeFileName(originalName), detected.mimeType(), bytes.length, storageKey
            ));
        } catch (RuntimeException exception) {
            fileStorage.delete(storageKey);
            throw exception;
        }
        audit.record(userId, "COURSE_ASSET_UPLOADED", "course_asset", assetId.toString(), courseId);
        return toResponse(course, schoolClasses.findById(course.getClassId()).orElseThrow(), false);
    }

    @Transactional(readOnly = true)
    public StoredPublicAsset publicAsset(UUID assetId) {
        CourseAsset asset = courseAssets.findById(assetId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Média introuvable."));
        Course course = courses.findById(asset.getCourseId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Média introuvable."));
        if (!course.isPublic()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Média introuvable.");
        }
        if (asset.getStorageKey() == null) {
            throw new ResponseStatusException(HttpStatus.GONE, "Le média historique est disponible uniquement à son URL d’origine.");
        }
        return new StoredPublicAsset(asset.getFileName(), asset.getMimeType(), fileStorage.read(asset.getStorageKey()));
    }

    private CourseResponse toResponse(Course course, SchoolClass schoolClass, boolean publicView) {
        List<CourseAssetResponse> assets = courseAssets.findAllByCourseIdInOrderByUploadedAtAsc(List.of(course.getId()))
                .stream().map(CourseAssetResponse::from).toList();
        return CourseResponse.from(course, schoolClass, publicView, assets);
    }

    private String normalizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return "media";
        }
        String normalized = fileName.replace('\\', '/');
        normalized = normalized.substring(normalized.lastIndexOf('/') + 1)
                .replaceAll("[\\p{Cntrl}]", "").trim();
        return normalized.isBlank() ? "media" : normalized.substring(0, Math.min(180, normalized.length()));
    }

    private boolean matchesSearch(CourseResponse course, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }
        String term = search.trim().toLowerCase(Locale.ROOT);
        return List.of(course.titre(), course.description(), course.matiere(), course.classeNom()).stream()
                .anyMatch(value -> value.toLowerCase(Locale.ROOT).contains(term));
    }

    private CursorPosition decodeCursor(String cursor) {
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] parts = decoded.split("\\|", 2);
            return new CursorPosition(Instant.parse(parts[0]), parts[1]);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Curseur de pagination invalide.");
        }
    }

    private String encodeCursor(CourseResponse course) {
        String value = course.createdAt() + "|" + course.id();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private String currentSchoolYear() {
        LocalDate today = LocalDate.now();
        int startYear = today.getMonthValue() < 9 ? today.getYear() - 1 : today.getYear();
        return startYear + "-" + (startYear + 1);
    }

    public record CourseQuery(
            String courseId,
            String classeId,
            String search,
            String anneeScolaire,
            String matiere,
            String typeRessource,
            String cursor,
            Integer limit
    ) {
    }

    private record CursorPosition(Instant createdAt, String id) {
    }

    public record StoredPublicAsset(String fileName, String mimeType, byte[] bytes) {
    }
}