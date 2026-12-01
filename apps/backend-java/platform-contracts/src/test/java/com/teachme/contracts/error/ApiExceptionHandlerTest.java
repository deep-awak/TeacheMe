package com.teachme.contracts.error;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class ApiExceptionHandlerTest {
    private final ApiExceptionHandler handler = new ApiExceptionHandler();

    @Test
    void hidesUnexpectedExceptionDetailsFromTheResponse() {
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/example");

        var response = handler.handleUnexpected(new IllegalStateException("private database detail"), request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("/api/example", response.getBody().path());
        assertEquals("Une erreur interne est survenue.", response.getBody().message());
        assertFalse(response.getBody().message().contains("private database detail"));
    }

    @Test
    void returnsNotFoundForAnUnmappedRoute() {
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/missing");

        var response = handler.handleNotFound(
                new NoResourceFoundException(HttpMethod.GET, "/api/missing"),
                request
        );

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals("Route API introuvable.", response.getBody().message());
    }
}