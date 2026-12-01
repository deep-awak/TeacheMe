CREATE TABLE courses (
    id VARCHAR(64) PRIMARY KEY,
    titre VARCHAR(120) NOT NULL,
    matiere VARCHAR(80) NOT NULL,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    school_year VARCHAR(20) NOT NULL,
    resource_type VARCHAR(24) NOT NULL,
    chapitre VARCHAR(120),
    description VARCHAR(4000) NOT NULL,
    author_user_id UUID NOT NULL,
    author_name VARCHAR(80) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    video_id VARCHAR(64),
    video_credit VARCHAR(200),
    illustration VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_course_resource_type CHECK (resource_type IN ('LECON', 'EXERCICE', 'EXAMEN', 'CONCOURS'))
);

CREATE INDEX idx_courses_class_created ON courses (class_id, created_at DESC, id DESC);
CREATE INDEX idx_courses_public_created ON courses (created_at DESC, id DESC) WHERE is_public = TRUE;