package com.teachme.education.controller;

import com.teachme.education.service.CommunityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class CommunityController {
    private final CommunityService community;

    @PostMapping("/api/events/proposals")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createProposal(@RequestBody Map<String, Object> request) {
        return community.createProposal(request);
    }

    @GetMapping("/api/community")
    public Map<String, Object> getCommunity(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam(required = false) String kind,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return community.getCommunity(identity, kind, search, cursor, limit);
    }

    @PostMapping("/api/community/groups/{id}/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Boolean> createPost(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody ContentRequest request
    ) {
        community.createPost(identity, id, request.content());
        return Map.of("ok", true);
    }

    @PostMapping("/api/community/posts/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Boolean> createComment(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody ContentRequest request
    ) {
        community.createComment(identity, id, request.content());
        return Map.of("ok", true);
    }

    @PostMapping("/api/community/posts/{id}/like")
    public Map<String, Boolean> toggleLike(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return Map.of("liked", community.toggleLike(identity, id));
    }

    @PostMapping("/api/community/elections/{id}/votes")
    public Map<String, Object> vote(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody DelegateVoteRequest request
    ) {
        UUID candidateId;
        try {
            candidateId = UUID.fromString(request.candidateId());
        } catch (RuntimeException exception) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Candidat invalide.");
        }
        return community.castDelegateVote(identity, id, candidateId);
    }

    @PostMapping("/api/community/publications/{id}/answer")
    public Map<String, Object> answerQuiz(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody QuizAnswerRequest request
    ) {
        return community.answerQuiz(identity, id, request.optionIndex());
    }

    @PostMapping("/api/community/publications/{id}/participate")
    public Map<String, Object> participate(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return community.participateInEvent(identity, id);
    }

    @GetMapping("/api/admin/event-proposals")
    public Map<String, Object> listProposals(@AuthenticationPrincipal Jwt identity) {
        return community.listProposals(identity);
    }

    @GetMapping("/api/community/admin/demo/elections")
    public Map<String, Object> demoElections(@AuthenticationPrincipal Jwt identity) {
        return community.demoElections(identity);
    }

    @PostMapping("/api/community/admin/demo/elections/{id}/close")
    public Map<String, Object> closeDemoElection(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return community.closeDemoElection(identity, id);
    }

    @GetMapping("/api/admin/publications")
    public Map<String, Object> listPublications(@AuthenticationPrincipal Jwt identity) {
        return community.listPublications(identity);
    }

    @PostMapping("/api/admin/publications")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createPublication(
            @AuthenticationPrincipal Jwt identity,
            @RequestBody Map<String, Object> request
    ) {
        return community.createPublication(identity, request);
    }

    @PostMapping("/api/admin/event-proposals/{id}/publish")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> publishProposal(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return community.publishProposal(identity, id);
    }

    public record ContentRequest(String content) { }
    public record DelegateVoteRequest(String candidateId) { }
    public record QuizAnswerRequest(Integer optionIndex) {
        public QuizAnswerRequest {
            if (optionIndex == null) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Réponse requise.");
        }
    }
}