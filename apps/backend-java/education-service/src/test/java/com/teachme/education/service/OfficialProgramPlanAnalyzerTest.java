package com.teachme.education.service;

import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramPlan;
import com.teachme.education.domain.SchoolClass;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OfficialProgramPlanAnalyzerTest {
    private final OfficialProgramPlanAnalyzer analyzer = new OfficialProgramPlanAnalyzer();

    @Test
    void extractsSubjectsTopicsAndBulletObjectivesFromPdfText() {
        OfficialProgram program = OfficialProgram.pending(
                "official-cls-test", SchoolClass.create("6e", "Collège", "6e", "collège"),
                null, "programme.pdf", null
        );
        String text = """
                MATHEMATIQUES DUREE 4 heures
                ALGEBRE
                ● Résoudre les équations du premier degré et vérifier les résultats obtenus.
                \f
                FRANÇAIS DUREE 3 heures
                GRAMMAIRE
                ● Identifier les propositions dans une phrase et expliquer leur fonction.
                """;

        OfficialProgramPlan plan = analyzer.analyze(program, text);

        assertEquals(2, plan.sections().size());
        assertEquals("Mathématiques", plan.sections().getFirst().matiere());
        assertEquals("Algèbre", plan.sections().getFirst().chapitre());
        assertTrue(plan.sections().getFirst().objectifs().getFirst().startsWith("Résoudre"));
        assertEquals(0, plan.sections().getFirst().quiz().getFirst().correctIndex());
        assertEquals(plan.sections().getFirst().id(), analyzer.analyze(program, text).sections().getFirst().id());
    }

    @Test
    void refusesToCreateAnInteractiveDraftWhenNoSubjectHeaderExists() {
        OfficialProgram program = OfficialProgram.pending(
                "official-cls-test", SchoolClass.create("6e", "Collège", "6e", "collège"),
                null, "programme.pdf", null
        );

        assertThrows(IllegalArgumentException.class, () -> analyzer.analyze(program, "Texte sans matière ni durée."));
    }
}