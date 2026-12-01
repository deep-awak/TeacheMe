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

import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BulletinServiceAccessTest {
    @Mock private JdbcTemplate jdbc;
    @Mock private StudentProfileRepository profiles;
    @Mock private SchoolClassRepository schoolClasses;
    @Mock private AuthAuthorizationClient authorization;

    @InjectMocks private BulletinService bulletins;

    @Test
    void externalStudentCannotDepositBeneficiaryBulletin() {
        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_EXTERNE", "VALIDE"));
        Jwt identity = Jwt.withTokenValue("token").header("alg", "none").subject(userId.toString()).build();

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> bulletins.deposit(identity, Map.of(), null));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(jdbc, profiles, schoolClasses);
    }
}