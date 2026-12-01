package com.teachme.education.service;

import com.teachme.education.domain.SchoolClass;
import com.teachme.education.repository.SchoolClassRepository;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SchoolClassServiceTest {
    @Test
    void normalizesNameAndLevelBeforeCheckingForDuplicates() {
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        when(schoolClasses.existsByNormalizedNameAndNormalizedLevel("classe de 6e", "college"))
                .thenReturn(true);
        SchoolClassService service = new SchoolClassService(schoolClasses);

        assertThrows(RuntimeException.class, () -> service.create(" Classe de 6e ", "COLLEGE "));

        verify(schoolClasses, never()).save(org.mockito.ArgumentMatchers.any(SchoolClass.class));
    }

    @Test
    void storesNormalizedClassNamesAndReturnsStableClassId() {
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        when(schoolClasses.existsByNormalizedNameAndNormalizedLevel("classe de 6e", "college"))
                .thenReturn(false);
        when(schoolClasses.save(org.mockito.ArgumentMatchers.any(SchoolClass.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        SchoolClassService service = new SchoolClassService(schoolClasses);

        SchoolClass created = service.create(" Classe de 6e ", "COLLEGE ");

        assertEquals("Classe de 6e", created.getNom());
        assertEquals("COLLEGE", created.getNiveau());
        assertEquals("cls-".length() + 36, created.getId().length());
    }
}