package com.teachme.importer;

import java.nio.file.Path;

record ImportArguments(Path snapshot, Path uploadsDirectory, boolean apply, boolean help) {
    static ImportArguments parse(String[] args) {
        Path snapshot = Path.of(System.getenv().getOrDefault("LEGACY_STATE_FILE", "/import/teachme-state.json"));
        Path uploads = Path.of(System.getenv().getOrDefault("LEGACY_UPLOADS_DIR", "/import/uploads"));
        boolean apply = false;
        boolean help = false;
        for (String arg : args) {
            if ("--apply".equals(arg)) apply = true;
            else if ("--help".equals(arg) || "-h".equals(arg)) help = true;
            else if (arg.startsWith("--snapshot=")) snapshot = Path.of(arg.substring("--snapshot=".length()));
            else if (arg.startsWith("--uploads-dir=")) uploads = Path.of(arg.substring("--uploads-dir=".length()));
            else throw new IllegalArgumentException("Argument inconnu : " + arg);
        }
        return new ImportArguments(snapshot, uploads, apply, help);
    }
}