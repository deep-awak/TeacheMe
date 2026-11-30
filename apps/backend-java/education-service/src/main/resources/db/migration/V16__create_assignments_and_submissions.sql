CREATE TABLE assignments (
    id UUID PRIMARY KEY,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    title VARCHAR(120) NOT NULL,
    subject VARCHAR(60) NOT NULL,
    instructions VARCHAR(1200) NOT NULL,
    due_at TIMESTAMPTZ NOT NULL,
    max_score INTEGER NOT NULL CHECK (max_score BETWEEN 1 AND 1000),
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_assignments_class_due ON assignments (class_id, due_at);

CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY,
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL,
    file_name VARCHAR(180) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes BETWEEN 1 AND 20971520),
    storage_key VARCHAR(255) NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    score INTEGER,
    feedback VARCHAR(1200),
    graded_by UUID,
    graded_at TIMESTAMPTZ,
    CONSTRAINT uq_assignment_submission_student UNIQUE (assignment_id, student_id),
    CONSTRAINT ck_assignment_submission_score CHECK (score IS NULL OR score >= 0),
    CONSTRAINT ck_assignment_submission_grade_state CHECK ((score IS NULL AND graded_by IS NULL AND graded_at IS NULL) OR
                                                           (score IS NOT NULL AND graded_by IS NOT NULL AND graded_at IS NOT NULL))
);

CREATE INDEX idx_assignment_submissions_assignment ON assignment_submissions (assignment_id, submitted_at DESC);