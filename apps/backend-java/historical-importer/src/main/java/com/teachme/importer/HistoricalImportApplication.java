package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootApplication
public class HistoricalImportApplication {
    public static void main(String[] args) {
        SpringApplication.run(HistoricalImportApplication.class, args);
    }

    @Bean
    CommandLineRunner importLegacyState(ObjectMapper objectMapper) {
        return args -> {
            ImportArguments options = ImportArguments.parse(args);
            if (options.help()) {
                System.out.println("Usage: java -jar historical-importer.jar [--snapshot=/path/to/teachme-state.json] [--uploads-dir=/path/to/uploads] [--apply]");
                System.out.println("Without --apply, the snapshot is validated and summarized without database writes.");
                return;
            }
            if (!Files.isRegularFile(options.snapshot())) {
                throw new IllegalArgumentException("Snapshot JSON introuvable : " + options.snapshot());
            }
            JsonNode root = objectMapper.readTree(options.snapshot().toFile());
            if (root.has("payload") && root.get("payload").isObject()) root = root.get("payload");
            LegacySnapshot snapshot = new LegacySnapshot(root, options.uploadsDirectory(), Path.of(System.getenv().getOrDefault("TEACHEME_STORAGE_PATH", "/app/data")));
            snapshot.validate();
            System.out.println(snapshot.summary(options.apply() ? "IMPORT" : "SIMULATION"));
            if (!options.apply()) return;

            ImportConnections connections = ImportConnections.fromEnvironment();
            new AuthStateImporter(snapshot).importState(connections.auth());
            var classIds = new EducationStateImporter(snapshot).importState(connections.education());
            new SessionsStateImporter(snapshot, classIds).importState(connections.sessions());
            System.out.println("Import terminé. Les conflits d’identifiants ont été ignorés; la commande peut être relancée sans écraser les données déjà présentes.");
        };
    }
}