package com.teachme.auth.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;

class GoogleOAuthConfigurationTest {
    @Test
    void usesConfiguredPublicRedirectUri() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("teachme.google.client-id", "client-id")
                .withProperty("teachme.google.client-secret", "client-secret")
                .withProperty("teachme.google.redirect-uri", "http://localhost:8080/api/auth/oauth2/callback/google");

        ClientRegistrationRepository registrations = new GoogleOAuthConfiguration()
                .clientRegistrationRepository(environment);

        assertEquals(
                "http://localhost:8080/api/auth/oauth2/callback/google",
                registrations.findByRegistrationId("google").getRedirectUri()
        );
    }
}