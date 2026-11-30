package com.teachme.education.service;

import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramPlan;
import com.teachme.education.domain.OfficialProgramQuiz;
import com.teachme.education.domain.OfficialProgramSection;
import org.springframework.stereotype.Component;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class OfficialProgramPlanAnalyzer {
    private static final Pattern SUBJECT_HEADER = Pattern.compile(
            "^([A-ZÀ-Ü][A-ZÀ-Ü ’'/-]{2,60})\\s+(?:DUREE|DURATION|FAHARETAN)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern NON_TOPIC = Pattern.compile(
            "^(?:TONDRO AO|AMIN.NY|FANDAHARAM|PIANARANA|PROGRAMME|SCOLAIRE|RATTRAPAGE|FANONERANA|REMEDIATION|REVISION|FAMERENANA|CATCH UP|NUMBER OF|PERIOD|DURATION|DUREE|OBJECTIF|OBJECTIFS|SPECIFIC OBJECTIVES|TANJONA|SEHO|ISAN.NY|FAHARETAN|MINISTERE|DIRECTION|DANS LE|LE PROGRAMM|TOMBANA|EVALUATION|FANITSIANA|VACANCES|FIALANTSASATRA|ROAVOLANA|PREMIER|PREMIERE|SECOND|SECONDE|TROISIEME|QUATRIEME|CINQUIEME|FIZAHAN-TAKILA|WEEK|SEMAINE|NOMBRE DE|REFERENCE|BIMESTRE|PERIODE|PERIOD|LECON|CHAPITRE)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern BULLET = Pattern.compile("[●\\uF0B7•▪]\\s*([^●\\uF0B7•▪]{25,260})");
    private static final Pattern INVALID_BULLET_OBJECTIVE = Pattern.compile(
            "\\b(?:seho|sessions? per week|number of sessions|isan-kerinandro|\\d+\\s*(?:minitra|ora|heures?))\\b",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern DATE = Pattern.compile("\\b\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}\\b");
    private static final Pattern UPPERCASE_TOPIC = Pattern.compile("[A-ZÀ-Ü]{3}");
    private static final Pattern TOPIC_YEAR = Pattern.compile("\\b(?:19|20)\\d{2}\\b");
    private static final List<SubjectAlias> SUBJECT_ALIASES = List.of(
            new SubjectAlias("MALAGASY", "Malagasy"),
            new SubjectAlias("FRANÇAIS", "Français"),
            new SubjectAlias("ANGLAIS", "Anglais"),
            new SubjectAlias("MATHEMATIQUES", "Mathématiques"),
            new SubjectAlias("SCIENCES PHYSIQUES", "Sciences physiques"),
            new SubjectAlias("SCIENCES DE LA VIE ET DE LA TERRE", "Sciences de la vie et de la Terre"),
            new SubjectAlias("EDUCATION PHYSIQUE ET SPORTIVE", "Éducation physique et sportive"),
            new SubjectAlias("EDUCATION CIVIQUE", "Éducation civique"),
            new SubjectAlias("GEOGRAPHIE", "Géographie"),
            new SubjectAlias("HISTOIRE", "Histoire"),
            new SubjectAlias("PHILOSOPHIE", "Philosophie"),
            new SubjectAlias("FFMOM", "FFMOM"),
            new SubjectAlias("TSIANJERY", "Tsianjery"),
            new SubjectAlias("SARY", "Sary"),
            new SubjectAlias("KAJY", "Kajy"),
            new SubjectAlias("FANABEAZANA NY HETSIKA AMAN-TSAPA", "Fanabeazana ny hetsika aman-tsapa")
    );

    public OfficialProgramPlan analyze(OfficialProgram program, String text) {
        Map<String, List<String>> subjectPages = extractSubjectPages(text);
        if (subjectPages.isEmpty()) {
            throw new IllegalArgumentException("Aucun en-tête de matière détecté dans le PDF.");
        }

        List<String> allObjectives = subjectPages.values().stream()
                .flatMap(pages -> extractBulletObjectives(String.join("\n", pages)).stream())
                .distinct()
                .toList();
        List<OfficialProgramSection> sections = new ArrayList<>();
        for (Map.Entry<String, List<String>> subject : subjectPages.entrySet()) {
            String subjectName = subject.getKey();
            List<String> pages = subject.getValue();
            String subjectText = String.join("\n", pages);
            List<String> subjectObjectives = extractBulletObjectives(subjectText);
            Map<String, String> topics = extractTopics(subjectName, pages);
            List<Map.Entry<String, String>> selectedTopics = new ArrayList<>(topics.entrySet().stream()
                    .filter(entry -> !entry.getKey().toLowerCase(Locale.FRENCH).contains(subjectName.toLowerCase(Locale.FRENCH)))
                    .limit(35)
                    .toList());
            if (selectedTopics.isEmpty()) {
                selectedTopics.add(Map.entry("Progression annuelle — " + subjectName,
                        String.join("\n", pages.stream().limit(2).toList())));
            }

            for (Map.Entry<String, String> topic : selectedTopics) {
                String title = topic.getKey();
                String pageText = topic.getValue();
                int titlePosition = pageText.toUpperCase(Locale.FRENCH).indexOf(title.toUpperCase(Locale.FRENCH));
                String nearbyText = titlePosition >= 0
                        ? pageText.substring(Math.max(0, titlePosition - 700), Math.min(pageText.length(), titlePosition + 900))
                        : pageText.substring(0, Math.min(900, pageText.length()));
                List<String> nearbyObjectives = extractBulletObjectives(nearbyText);
                List<String> objectives = (nearbyObjectives.isEmpty() ? subjectObjectives : nearbyObjectives).stream()
                        .limit(3).toList();
                List<String> safeObjectives = objectives.isEmpty()
                        ? List.of("Repérer les notions et compétences prévues dans la partie « " + title + " » du programme officiel.")
                        : objectives;
                String chapter = canonicalTopic(title);
                String summary = nearbyText.replaceAll("\\s+", " ").trim();
                if (summary.length() > 700) {
                    summary = summary.substring(0, 697).trim() + "...";
                }
                String illustration = illustrationFor(subjectName);
                String search = URLEncoder.encode(
                        subjectName + " " + chapter + " cours Madagascar " + program.getClassName(), StandardCharsets.UTF_8
                );
                String sectionId = stableSectionId(program.getId(), subjectName, chapter);
                sections.add(new OfficialProgramSection(
                        sectionId,
                        subjectName,
                        chapter,
                        safeObjectives,
                        summary.isEmpty() ? "Extrait du programme officiel MEN pour " + subjectName + "." : summary,
                        illustration,
                        List.of(makeQuiz(subjectName, safeObjectives.getFirst(), allObjectives,
                                "Pré-test : quel objectif officiel se rapporte à « " + chapter + " » ?")),
                        List.of(makeQuiz(subjectName, safeObjectives.getFirst(),
                                subjectObjectives.size() > 1 ? subjectObjectives : allObjectives,
                                "Après l’étude, quel objectif officiel se rapporte à « " + chapter + " » ?")),
                        "https://www.youtube.com/results?search_query=" + search,
                        null,
                        null,
                        null,
                        null
                ));
            }
        }
        if (sections.isEmpty()) {
            throw new IllegalArgumentException("Aucun chapitre exploitable n’a été détecté dans le PDF.");
        }
        return new OfficialProgramPlan(
                "Programme interactif — " + program.getClassName(),
                "Répartition annuelle officielle 2021–2022",
                sections
        );
    }

    private Map<String, List<String>> extractSubjectPages(String text) {
        Map<String, List<String>> subjectPages = new LinkedHashMap<>();
        String currentSubject = "";
        for (String page : text.split("\\f")) {
            String[] lines = page.split("\\R");
            for (int index = 0; index < lines.length; index++) {
                String header = (lines[index] + " " + (index + 1 < lines.length ? lines[index + 1] : ""))
                        .replaceAll("\\s+", " ").trim();
                Matcher matcher = SUBJECT_HEADER.matcher(header);
                if (matcher.find()) {
                    currentSubject = canonicalSubject(matcher.group(1).trim());
                    subjectPages.computeIfAbsent(currentSubject, ignored -> new ArrayList<>());
                }
            }
            if (!currentSubject.isBlank()) {
                subjectPages.get(currentSubject).add(page);
            }
        }
        return subjectPages;
    }

    private Map<String, String> extractTopics(String subject, List<String> pages) {
        Map<String, String> topics = new LinkedHashMap<>();
        for (String page : pages) {
            for (String rawLine : page.split("\\R")) {
                String line = cleanLine(rawLine);
                if (isTopic(line, subject)) {
                    topics.putIfAbsent(line, page);
                }
            }
        }
        return topics;
    }

    private List<String> extractBulletObjectives(String text) {
        Set<String> objectives = new LinkedHashSet<>();
        Matcher matcher = BULLET.matcher(text);
        while (matcher.find()) {
            String objective = cleanLine(matcher.group(1)).replaceAll("[.;]+$", "");
            if (objective.length() < 30 || NON_TOPIC.matcher(objective).find()
                    || INVALID_BULLET_OBJECTIVE.matcher(objective).find() || DATE.matcher(objective).find()) {
                continue;
            }
            objectives.add(objective);
        }
        return objectives.stream().limit(40).toList();
    }

    private boolean isTopic(String value, String subject) {
        String line = cleanLine(value);
        if (line.length() < 6 || line.length() > 100 || NON_TOPIC.matcher(line).find()
                || !UPPERCASE_TOPIC.matcher(line).find()
                || !line.equals(line.toUpperCase(Locale.FRENCH))
                || line.equalsIgnoreCase(subject)
                || line.matches("^\\d+[./ -].*")
                || TOPIC_YEAR.matcher(line).find()) {
            return false;
        }
        return true;
    }

    private OfficialProgramQuiz makeQuiz(String subject, String objective, List<String> distractors, String question) {
        List<String> options = new ArrayList<>();
        options.add(objective);
        distractors.stream().filter(candidate -> !candidate.equals(objective)).limit(2).forEach(options::add);
        while (options.size() < 3) {
            options.add("Réviser les notions officielles de " + subject + " avant de répondre.");
        }
        return new OfficialProgramQuiz(question, options, 0);
    }

    private String canonicalSubject(String subject) {
        String normalized = normalize(subject);
        return SUBJECT_ALIASES.stream()
                .filter(alias -> normalize(alias.source()).equals(normalized))
                .map(SubjectAlias::target)
                .findFirst()
                .orElseGet(() -> sentenceCase(subject));
    }

    private String illustrationFor(String subject) {
        String normalized = normalize(subject);
        if (normalized.matches(".*(MATH|KAJY|ALGEBRE|GEOMETRIE).*")) return "equations";
        if (normalized.matches(".*(PHYSIQUE|MOUVEMENT|SCIENCES).*")) return "mouvement";
        return "fractions";
    }

    private String cleanLine(String value) {
        return value.replaceAll("^[\\s●\\uF0B7•▪-]+", "").replaceAll("\\s+", " ").trim();
    }

    private String sentenceCase(String value) {
        String normalized = value.toLowerCase(Locale.FRENCH);
        if (normalized.isEmpty()) return normalized;
        return normalized.substring(0, 1).toUpperCase(Locale.FRENCH) + normalized.substring(1);
    }

    private String canonicalTopic(String topic) {
        return switch (normalize(topic)) {
            case "ALGEBRE" -> "Algèbre";
            default -> sentenceCase(topic);
        };
    }

    private String normalize(String value) {
        return java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toUpperCase(Locale.ROOT);
    }

    private String stableSectionId(String programId, String subject, String chapter) {
        String source = programId + ":" + subject + ":" + chapter;
        return "section-" + UUID.nameUUIDFromBytes(source.getBytes(StandardCharsets.UTF_8)).toString().substring(0, 10);
    }

    private record SubjectAlias(String source, String target) {
    }
}