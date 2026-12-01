package com.teachme.education.controller;

import com.teachme.education.dto.ProfileLearningResponse;
import com.teachme.education.service.OfficialProgramLearningService;
import com.teachme.education.service.BulletinService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ProfileLearningController {
    private final OfficialProgramLearningService learning;
    private final BulletinService bulletins;

    @GetMapping("/api/profile/learning")
    public Map<String, ProfileLearningResponse> learning(@AuthenticationPrincipal Jwt identity) {
        return Map.of("learning", new ProfileLearningResponse(bulletins.profileBulletins(identity), learning.profileBadges(identity)));
    }
}