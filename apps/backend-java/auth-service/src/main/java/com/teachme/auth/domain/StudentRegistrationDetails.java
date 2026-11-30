package com.teachme.auth.domain;

import java.io.Serializable;

public record StudentRegistrationDetails(String fullName, String classId, boolean guardianConsent) implements Serializable {
}