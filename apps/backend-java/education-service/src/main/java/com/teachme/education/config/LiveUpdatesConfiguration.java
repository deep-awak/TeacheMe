package com.teachme.education.config;

import com.teachme.education.service.LiveUpdatesHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.Arrays;

@Configuration
@EnableWebSocket
public class LiveUpdatesConfiguration implements WebSocketConfigurer {
    private final LiveUpdatesHandler handler;
    private final LiveUpdatesHandshakeInterceptor handshakeInterceptor;
    private final String allowedOrigins;

    public LiveUpdatesConfiguration(
            LiveUpdatesHandler handler,
            LiveUpdatesHandshakeInterceptor handshakeInterceptor,
            @Value("${teachme.cors.allowed-origins}") String allowedOrigins
    ) {
        this.handler = handler;
        this.handshakeInterceptor = handshakeInterceptor;
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        String[] origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim).filter(origin -> !origin.isEmpty()).toArray(String[]::new);
        registry.addHandler(handler, "/ws").addInterceptors(handshakeInterceptor).setAllowedOrigins(origins);
    }
}