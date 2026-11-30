package com.teachme.education.config;

import com.teachme.education.service.AuthAuthorizationClient;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.socket.WebSocketHandler;

import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LiveUpdatesHandshakeInterceptorTest {
    private final AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
    private final LiveUpdatesHandshakeInterceptor interceptor = new LiveUpdatesHandshakeInterceptor(authorization);
    private final WebSocketHandler handler = mock(WebSocketHandler.class);

    @Test
    void rejectsHandshakeWithoutAuthenticatedPrincipal() throws Exception {
        MockHttpServletResponse servletResponse = new MockHttpServletResponse();
        ServletServerHttpResponse response = new ServletServerHttpResponse(servletResponse);

        boolean accepted = interceptor.beforeHandshake(request(null), response, handler, new HashMap<>());

        assertFalse(accepted);
        assertEquals(HttpStatus.UNAUTHORIZED.value(), servletResponse.getStatus());
    }

    @Test
    void rejectsInvalidAndInactiveAccounts() throws Exception {
        MockHttpServletResponse invalidServletResponse = new MockHttpServletResponse();
        ServletServerHttpResponse invalidResponse = new ServletServerHttpResponse(invalidServletResponse);
        boolean invalidAccepted = interceptor.beforeHandshake(request("not-a-uuid"), invalidResponse, handler, new HashMap<>());
        assertFalse(invalidAccepted);
        assertEquals(HttpStatus.UNAUTHORIZED.value(), invalidServletResponse.getStatus());

        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "ELEV", "EN_ATTENTE"));
        MockHttpServletResponse inactiveServletResponse = new MockHttpServletResponse();
        ServletServerHttpResponse inactiveResponse = new ServletServerHttpResponse(inactiveServletResponse);
        boolean inactiveAccepted = interceptor.beforeHandshake(request(userId.toString()), inactiveResponse, handler, new HashMap<>());
        assertFalse(inactiveAccepted);
        assertEquals(HttpStatus.FORBIDDEN.value(), inactiveServletResponse.getStatus());
    }

    @Test
    void acceptsActiveAccountAndCarriesTrustedIdentityIntoSocketSession() throws Exception {
        UUID userId = UUID.randomUUID();
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "ELEV", "VALIDE"));
        MockHttpServletResponse servletResponse = new MockHttpServletResponse();
        ServletServerHttpResponse response = new ServletServerHttpResponse(servletResponse);
        Map<String, Object> attributes = new HashMap<>();

        boolean accepted = interceptor.beforeHandshake(request(userId.toString()), response, handler, attributes);

        assertTrue(accepted);
        assertEquals(userId, attributes.get(LiveUpdatesHandshakeInterceptor.USER_ID));
    }

    private ServerHttpRequest request(String subject) throws Exception {
        MockHttpServletRequest servletRequest = new MockHttpServletRequest();
        Principal principal = () -> subject;
        if (subject != null) servletRequest.setUserPrincipal(principal);
        servletRequest.setRequestURI("/ws");
        return new ServletServerHttpRequest(servletRequest);
    }
}