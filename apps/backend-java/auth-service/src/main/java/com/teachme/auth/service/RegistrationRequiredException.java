package com.teachme.auth.service;

public class RegistrationRequiredException extends RuntimeException {
    public RegistrationRequiredException() {
        super("No TeachMe profile is linked to this Google account.");
    }
}