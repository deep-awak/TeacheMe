INSERT INTO school_classes (id, nom, niveau, normalized_name, normalized_level)
VALUES
    ('cls-primaire-cp', 'CP', 'Primaire', 'cp', 'primaire'),
    ('cls-primaire-ce1', 'CE1', 'Primaire', 'ce1', 'primaire'),
    ('cls-primaire-ce2', 'CE2', 'Primaire', 'ce2', 'primaire'),
    ('cls-primaire-cm1', 'CM1', 'Primaire', 'cm1', 'primaire'),
    ('cls-primaire-cm2', 'CM2', 'Primaire', 'cm2', 'primaire'),
    ('cls-college-6e', '6e', 'Collège', '6e', 'collège'),
    ('cls-college-5e', '5e', 'Collège', '5e', 'collège'),
    ('cls-college-4e', '4e', 'Collège', '4e', 'collège'),
    ('cls-college-3e', '3e', 'Collège', '3e', 'collège'),
    ('cls-lycee-seconde', 'Seconde', 'Lycée', 'seconde', 'lycée'),
    ('cls-lycee-premiere', 'Première', 'Lycée', 'première', 'lycée'),
    ('cls-lycee-terminale', 'Terminale', 'Lycée', 'terminale', 'lycée')
ON CONFLICT (id) DO NOTHING;