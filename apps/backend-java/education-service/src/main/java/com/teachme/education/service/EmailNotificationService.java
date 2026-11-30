package com.teachme.education.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class EmailNotificationService {
    private final ObjectProvider<JavaMailSender> mailSenders;
    private final boolean enabled;
    private final String from;

    public EmailNotificationService(
            ObjectProvider<JavaMailSender> mailSenders,
            @Value("${teachme.notifications.email.enabled:false}") boolean enabled,
            @Value("${teachme.notifications.email.from:}") String from
    ) {
        this.mailSenders = mailSenders;
        this.enabled = enabled;
        this.from = from;
    }

    public void send(String recipient, String subject, String body) {
        if (!enabled || recipient == null || recipient.isBlank() || from.isBlank()) return;
        JavaMailSender sender = mailSenders.getIfAvailable();
        if (sender == null) return;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
        } catch (RuntimeException exception) {
            log.warn("Could not deliver a TeachMe notification email.", exception);
        }
    }
}