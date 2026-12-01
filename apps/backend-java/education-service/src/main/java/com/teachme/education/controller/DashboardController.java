package com.teachme.education.controller;

import com.teachme.education.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class DashboardController {
    private final DashboardService dashboard;

    @GetMapping("/api/dashboard")
    public DashboardService.StudentDashboard student(@AuthenticationPrincipal Jwt identity) {
        return dashboard.student(identity);
    }

    @GetMapping("/api/admin/dashboard")
    public DashboardService.AdminDashboard administrator(@AuthenticationPrincipal Jwt identity) {
        return dashboard.administrator(identity);
    }
}