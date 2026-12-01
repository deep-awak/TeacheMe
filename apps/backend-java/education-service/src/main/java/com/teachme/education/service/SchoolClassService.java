package com.teachme.education.service;

import com.teachme.education.domain.SchoolClass;
import com.teachme.education.repository.SchoolClassRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class SchoolClassService {
    private final SchoolClassRepository schoolClasses;

    @Transactional(readOnly = true)
    public List<SchoolClass> list() {
        return schoolClasses.findAllByOrderByNomAscNiveauAsc();
    }

    @Transactional
    public SchoolClass create(String nom, String niveau) {
        String normalizedName = nom.trim().toLowerCase(Locale.ROOT);
        String normalizedLevel = niveau.trim().toLowerCase(Locale.ROOT);
        if (schoolClasses.existsByNormalizedNameAndNormalizedLevel(normalizedName, normalizedLevel)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette classe existe déjà pour ce niveau.");
        }
        return schoolClasses.save(SchoolClass.create(
                nom.trim(),
                niveau.trim(),
                normalizedName,
                normalizedLevel
        ));
    }
}