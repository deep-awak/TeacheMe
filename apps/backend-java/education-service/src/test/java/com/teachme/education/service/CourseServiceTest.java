package com.teachme.education.service;

import com.teachme.education.domain.Course;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.dto.CoursePageResponse;
import com.teachme.education.repository.CourseRepository;
import com.teachme.education.repository.CourseAssetRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.storage.EducationFileStorage;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CourseServiceTest {
    @Test
    void publicCourseListDoesNotExposePrivateCourses() {
        CourseRepository courses = mock(CourseRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        SchoolClass schoolClass = SchoolClass.create("Classe de 6e", "Collège", "classe de 6e", "collège");
        Course publicCourse = course(schoolClass, true, "Public lesson");
        Course privateCourse = course(schoolClass, false, "Private lesson");
        when(courses.findAll()).thenReturn(List.of(publicCourse, privateCourse));
        when(schoolClasses.findAll()).thenReturn(List.of(schoolClass));
        CourseService service = new CourseService(
                courses, schoolClasses, profiles, authorization,
                mock(CourseAssetRepository.class), mock(EducationFileStorage.class), mock(AuditService.class)
        );

        CoursePageResponse page = service.list(
                new CourseService.CourseQuery(null, null, null, null, null, null, null, 20),
                null,
                true
        );

        assertEquals(1, page.items().size());
        assertEquals("Public lesson", page.items().getFirst().titre());
        assertEquals("Équipe TeachMe", page.items().getFirst().auteurNom());
    }

    @Test
    void onlySuperadminsCanCreatePublicCourses() {
        CourseRepository courses = mock(CourseRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        Jwt identity = mock(Jwt.class);
        UUID userId = UUID.randomUUID();
        when(identity.getSubject()).thenReturn(userId.toString());
        when(authorization.currentAuthorization(userId)).thenReturn(
                new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_BENEFICIAIRE", "VALIDE")
        );
        CourseService service = new CourseService(
                courses, schoolClasses, profiles, authorization,
                mock(CourseAssetRepository.class), mock(EducationFileStorage.class), mock(AuditService.class)
        );
        var request = new com.teachme.education.dto.CreateCourseRequest(
                "Mathématiques", "Mathématiques", "cls-1", "Description pédagogique", null, null,
                null, true, null, null, null
        );

        assertThrows(ResponseStatusException.class, () -> service.create(identity, request));

        verify(courses, never()).save(org.mockito.ArgumentMatchers.any(Course.class));
    }

    @Test
    void uploadRejectsNonSuperadminBeforeWritingAnyMedia() {
        CourseRepository courses = mock(CourseRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        CourseAssetRepository courseAssets = mock(CourseAssetRepository.class);
        EducationFileStorage storage = mock(EducationFileStorage.class);
        Jwt identity = mock(Jwt.class);
        UUID userId = UUID.randomUUID();
        when(identity.getSubject()).thenReturn(userId.toString());
        when(authorization.currentAuthorization(userId)).thenReturn(
                new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_BENEFICIAIRE", "VALIDE")
        );
        CourseService service = new CourseService(courses, schoolClasses, profiles, authorization, courseAssets, storage, mock(AuditService.class));

        assertThrows(ResponseStatusException.class,
                () -> service.uploadAsset(identity, "course-1", "image.png", new byte[]{(byte) 0x89, 'P', 'N', 'G'}));

        verify(courses, never()).findById("course-1");
        verify(storage, never()).store(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any(UUID.class), org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any(byte[].class));
    }

    private Course course(SchoolClass schoolClass, boolean isPublic, String title) {
        return Course.create(
                title,
                "Mathématiques",
                schoolClass.getId(),
                "2025-2026",
                "LECON",
                null,
                "Cours de mathématiques",
                UUID.randomUUID(),
                "TeachMe",
                isPublic,
                null,
                null,
                null
        );
    }
}