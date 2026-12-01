CREATE TABLE school_classes (
    id VARCHAR(64) PRIMARY KEY,
    nom VARCHAR(50) NOT NULL,
    niveau VARCHAR(40) NOT NULL,
    normalized_name VARCHAR(50) NOT NULL,
    normalized_level VARCHAR(40) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_school_classes_name_level UNIQUE (normalized_name, normalized_level)
);

CREATE TABLE student_profiles (
    user_id UUID PRIMARY KEY,
    full_name VARCHAR(80) NOT NULL,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    bio VARCHAR(280) NOT NULL DEFAULT '',
    avatar_id INTEGER NOT NULL DEFAULT 0 CHECK (avatar_id BETWEEN 0 AND 23),
    guardian_consent_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_student_profiles_class_id ON student_profiles (class_id);