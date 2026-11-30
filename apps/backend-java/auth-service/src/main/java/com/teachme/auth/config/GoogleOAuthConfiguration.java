package com.teachme.auth.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;

@Configuration
@Conditional(GoogleOAuthEnabledCondition.class)
public class GoogleOAuthConfiguration {
    @Bean
    ClientRegistrationRepository clientRegistrationRepository(
            org.springframework.core.env.Environment environment
    ) {
        ClientRegistration google = ClientRegistration.withRegistrationId("google")
                .clientId(environment.getRequiredProperty("teachme.google.client-id"))
                .clientSecret(environment.getRequiredProperty("teachme.google.client-secret"))
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .issuerUri("https://accounts.google.com")
                .redirectUri(environment.getRequiredProperty("teachme.google.redirect-uri"))
                .scope("openid", "email", "profile")
                .authorizationUri("https://accounts.google.com/o/oauth2/v2/auth")
                .tokenUri("https://oauth2.googleapis.com/token")
                .userInfoUri("https://openidconnect.googleapis.com/v1/userinfo")
                .userNameAttributeName("sub")
                .jwkSetUri("https://www.googleapis.com/oauth2/v3/certs")
                .clientName("Google")
                .build();
        return new InMemoryClientRegistrationRepository(google);
    }
}