CREATE TABLE assessments (
    id VARCHAR(80) PRIMARY KEY,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    title VARCHAR(120) NOT NULL,
    subject VARCHAR(60) NOT NULL,
    instructions VARCHAR(1200) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    questions JSONB NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_assessment_time_range CHECK (ends_at > starts_at),
    CONSTRAINT ck_assessment_question_count CHECK (jsonb_array_length(questions) BETWEEN 1 AND 20)
);

CREATE INDEX idx_assessments_class_start ON assessments (class_id, starts_at);

CREATE TABLE assessment_attempts (
    id UUID PRIMARY KEY,
    assessment_id VARCHAR(80) NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    answers JSONB NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_assessment_attempt_user UNIQUE (assessment_id, user_id)
);