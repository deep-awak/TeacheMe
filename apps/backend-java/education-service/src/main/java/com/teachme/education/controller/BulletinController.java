package com.teachme.education.controller;

import com.teachme.education.service.BulletinService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class BulletinController {
    private final BulletinService bulletins;

    @GetMapping("/api/bulletins")
    public Map<String, Object> list(@AuthenticationPrincipal Jwt identity) {
        return bulletins.list(identity);
    }

    @PostMapping(value = "/api/bulletins", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> deposit(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam Map<String, Object> form,
            @RequestParam(required = false) MultipartFile attachment
    ) {
        return bulletins.deposit(identity, form, attachment);
    }

    @PostMapping("/api/bulletins/{id}/decrypt")
    public Map<String, Object> decrypt(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return bulletins.decrypt(identity, id);
    }

    @GetMapping("/api/bulletins/audits")
    public Map<String, Object> audits(@AuthenticationPrincipal Jwt identity) {
        return bulletins.audits(identity);
    }
}