package com.teachme.auth.domain;

public record GoogleIdentity(String subject, String email, String name, boolean emailVerified) {
}