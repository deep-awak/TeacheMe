package com.teachme.education.controller;

import com.teachme.education.service.AuditService;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class InternalAuditControllerTest {
    private final AuditService audit = mock(AuditService.class);
    private final InternalAuditController controller = new InternalAuditController(audit, "internal-secret");

    @Test
    void rejectsIncorrectInternalServiceToken() {
        UUID actorId = UUID.randomUUID();
        var request = new InternalAuditController.AuditEventRequest(actorId, "SESSION_ATTENDANCE_RECORDED",
                "study_session", "ses-1", "");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> controller.record("wrong-secret", request));

        assertEquals(401, exception.getStatusCode().value());
        verify(audit, never()).record(actorId, "SESSION_ATTENDANCE_RECORDED", "study_session", "ses-1", "");
    }

    @Test
    void recordsEventsFromTrustedInternalService() {
        UUID actorId = UUID.randomUUID();
        var request = new InternalAuditController.AuditEventRequest(actorId, "SESSION_ATTENDANCE_RECORDED",
                "study_session", "ses-1", "participants=2");

        controller.record("internal-secret", request);

        verify(audit).record(actorId, "SESSION_ATTENDANCE_RECORDED", "study_session", "ses-1", "participants=2");
    }
}