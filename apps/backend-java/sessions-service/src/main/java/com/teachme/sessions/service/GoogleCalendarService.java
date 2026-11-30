package com.teachme.sessions.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.teachme.sessions.domain.GoogleCalendarCredential;
import com.teachme.sessions.domain.GoogleCalendarOAuthState;
import com.teachme.sessions.repository.GoogleCalendarCredentialRepository;
import com.teachme.sessions.repository.GoogleCalendarOAuthStateRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@Service
public class GoogleCalendarService {
    private static final String CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
    private final GoogleCalendarCredentialRepository credentials;
    private final GoogleCalendarOAuthStateRepository states;
    private final GoogleCalendarTokenCipher tokenCipher;
    private final RestClient google;
    private final String clientId;
    private final String clientSecret;
    private final String callbackUrl;
    private final String frontendBaseUrl;

    public GoogleCalendarService(
            GoogleCalendarCredentialRepository credentials,
            GoogleCalendarOAuthStateRepository states,
            GoogleCalendarTokenCipher tokenCipher,
            @Value("${teachme.google.client-id}") String clientId,
            @Value("${teachme.google.client-secret}") String clientSecret,
            @Value("${teachme.google.callback-url}") String callbackUrl,
            @Value("${teachme.frontend-base-url}") String frontendBaseUrl
    ) {
        this.credentials = credentials;
        this.states = states;
        this.tokenCipher = tokenCipher;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.callbackUrl = callbackUrl;
        this.frontendBaseUrl = frontendBaseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(8));
        this.google = RestClient.builder().requestFactory(factory).build();
    }

    @Transactional
    public String startConsent(UUID userId) {
        requireConfigured();
        states.deleteAllByExpiresAtBefore(Instant.now());
        String state = UUID.randomUUID() + UUID.randomUUID().toString().replace("-", "");
        states.save(GoogleCalendarOAuthState.create(hash(state), userId, Instant.now().plus(Duration.ofMinutes(10))));
        return UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", callbackUrl)
                .queryParam("response_type", "code")
                .queryParam("scope", CALENDAR_SCOPE)
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("include_granted_scopes", "true")
                .queryParam("state", state)
                .build().encode().toUriString();
    }

    @Transactional
    public String completeConsent(String code, String state, String error) {
        if (state == null || state.isBlank()) return frontendRedirect("calendar_error", "invalid_state");
        GoogleCalendarOAuthState savedState = states.findById(hash(state)).orElse(null);
        if (savedState == null || savedState.getExpiresAt().isBefore(Instant.now())) {
            if (savedState != null) states.delete(savedState);
            return frontendRedirect("calendar_error", "invalid_state");
        }
        states.delete(savedState);
        if (error != null || code == null || code.isBlank()) return frontendRedirect("calendar_error", "consent_denied");
        requireConfigured();

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("code", code);
        form.add("grant_type", "authorization_code");
        form.add("redirect_uri", callbackUrl);
        JsonNode tokenResponse = google.post().uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
        if (tokenResponse == null || !tokenResponse.hasNonNull("refresh_token")) {
            GoogleCalendarCredential existing = credentials.findById(savedState.getUserId()).orElse(null);
            if (existing == null) return frontendRedirect("calendar_error", "refresh_token_unavailable");
            return frontendRedirect("calendar_connected", "true");
        }
        String refreshToken = tokenResponse.get("refresh_token").asText();
        GoogleCalendarCredential credential = credentials.findById(savedState.getUserId())
                .orElseGet(() -> GoogleCalendarCredential.create(savedState.getUserId(), tokenCipher.encrypt(refreshToken)));
        credential.update(tokenCipher.encrypt(refreshToken));
        credentials.save(credential);
        return frontendRedirect("calendar_connected", "true");
    }

    @Transactional(readOnly = true)
    public boolean isConnected(UUID userId) {
        return credentials.existsById(userId);
    }

    @Transactional
    public void disconnect(UUID userId) {
        GoogleCalendarCredential credential = credentials.findById(userId).orElse(null);
        if (credential == null) return;
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("token", tokenCipher.decrypt(credential.getEncryptedRefreshToken()));
        try {
            google.post().uri("https://oauth2.googleapis.com/revoke")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().toBodilessEntity();
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode() != HttpStatus.BAD_REQUEST) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google n’a pas pu révoquer l’accès Calendar.");
            }
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google n’a pas pu révoquer l’accès Calendar.");
        }
        credentials.delete(credential);
    }

    public void cancelMeeting(UUID userId, String eventId) {
        if (!credentials.existsById(userId)) return;
        String accessToken = accessToken(userId);
        try {
            google.delete().uri("https://www.googleapis.com/calendar/v3/calendars/primary/events/{id}", eventId)
                    .header("Authorization", "Bearer " + accessToken).retrieve().toBodilessEntity();
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode() != HttpStatus.NOT_FOUND) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google Calendar n’a pas pu annuler l’événement.");
            }
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google Calendar n’a pas pu annuler l’événement.");
        }
    }

    public MeetResult createMeeting(UUID userId, String sessionId, String summary, String description, Instant startsAt, Instant endsAt) {
        String accessToken = accessToken(userId);
        String eventId = UUID.nameUUIDFromBytes(("teachme:" + sessionId).getBytes(StandardCharsets.UTF_8))
                .toString().replace("-", "");
        Map<String, Object> event = Map.of(
                "id", eventId,
                "summary", summary,
                "description", description,
                "start", Map.of("dateTime", startsAt.toString()),
                "end", Map.of("dateTime", endsAt.toString()),
                "conferenceData", Map.of("createRequest", Map.of(
                        "requestId", eventId + "-meet",
                        "conferenceSolutionKey", Map.of("type", "hangoutsMeet")
                ))
        );
        JsonNode response;
        try {
            response = google.post().uri("https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1")
                    .header("Authorization", "Bearer " + accessToken).contentType(MediaType.APPLICATION_JSON)
                    .body(event).retrieve().body(JsonNode.class);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode() != HttpStatus.CONFLICT) throw exception;
            response = google.get().uri("https://www.googleapis.com/calendar/v3/calendars/primary/events/{id}", eventId)
                    .header("Authorization", "Bearer " + accessToken).retrieve().body(JsonNode.class);
        }
        if (response == null) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google Calendar n’a pas confirmé la création de l’événement.");
        String resolvedId = response.path("id").asText(eventId);
        String meetUrl = response.path("hangoutLink").asText(null);
        if (meetUrl == null && response.path("conferenceData").path("entryPoints").isArray()) {
            for (JsonNode entry : response.path("conferenceData").path("entryPoints")) {
                if ("video".equals(entry.path("entryPointType").asText())) {
                    meetUrl = entry.path("uri").asText(null);
                    break;
                }
            }
        }
        return new MeetResult(resolvedId, meetUrl);
    }

    private String accessToken(UUID userId) {
        requireConfigured();
        String encryptedToken = credentials.findById(userId)
                .map(GoogleCalendarCredential::getEncryptedRefreshToken)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Connectez Google Calendar avant de planifier une session."));
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("refresh_token", tokenCipher.decrypt(encryptedToken));
        form.add("grant_type", "refresh_token");
        JsonNode response = google.post().uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
        if (response == null || !response.hasNonNull("access_token")) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Google n’a pas renouvelé l’accès à Calendar.");
        }
        return response.get("access_token").asText();
    }

    private void requireConfigured() {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Google Calendar n’est pas configuré.");
        }
    }

    private String frontendRedirect(String key, String value) {
        return UriComponentsBuilder.fromUriString(frontendBaseUrl).queryParam(key, value).build().encode().toUriString();
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de vérifier l’état OAuth.", exception);
        }
    }

    public record MeetResult(String eventId, String meetUrl) { }
}