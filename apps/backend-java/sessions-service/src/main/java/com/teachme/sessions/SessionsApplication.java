package com.teachme.sessions;

import com.teachme.contracts.error.ApiExceptionHandler;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Import;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@Import(ApiExceptionHandler.class)
@EnableScheduling
public class SessionsApplication {
    public static void main(String[] args) {
        SpringApplication.run(SessionsApplication.class, args);
    }
}