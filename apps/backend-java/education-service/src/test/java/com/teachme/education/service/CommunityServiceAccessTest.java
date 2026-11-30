package com.teachme.education.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CommunityServiceAccessTest {
    @Mock private JdbcTemplate jdbc;
    @Mock private StudentProfileRepository profiles;
    @Mock private SchoolClassRepository schoolClasses;
    @Mock private AuthAuthorizationClient authorization;

    @InjectMocks private CommunityService community;

    @Test
    void pendingStudentCannotReadCommunity() {
        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_BENEFICIAIRE", "EN_ATTENTE"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> community.getCommunity(identity(userId), null, null, null, 20));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(jdbc, profiles, schoolClasses);
    }

    @Test
    void superadminCannotUseStudentClassCommunity() {
        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "SUPERADMIN", "VALIDE"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> community.getCommunity(identity(userId), null, null, null, 20));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(profiles, never()).findById(userId);
        verifyNoInteractions(jdbc, schoolClasses);
    }

    @Test
    void demoElectionsAreEmptyWhenDemoModeIsDisabled() {
        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "SUPERADMIN", "VALIDE"));

        Map<String, Object> result = community.demoElections(identity(userId));

        assertEquals(false, result.get("enabled"));
        assertEquals(java.util.List.of(), result.get("elections"));
        verifyNoInteractions(jdbc, profiles, schoolClasses);
    }

    private static Jwt identity(UUID userId) {
        return Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject(userId.toString())
                .build();
    }
}