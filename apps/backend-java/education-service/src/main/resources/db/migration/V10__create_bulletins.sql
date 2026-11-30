CREATE TABLE student_bulletins (
    id VARCHAR(100) PRIMARY KEY,
    student_id UUID NOT NULL,
    period VARCHAR(60) NOT NULL,
    encrypted_payload TEXT NOT NULL,
    fingerprint VARCHAR(64) NOT NULL,
    encrypted_attachment BYTEA,
    attachment_name VARCHAR(255),
    profile_summary_consent BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX student_bulletins_student_created_idx ON student_bulletins(student_id, created_at DESC);
CREATE INDEX student_bulletins_created_idx ON student_bulletins(created_at DESC);

CREATE TABLE bulletin_decryption_audits (
    id VARCHAR(100) PRIMARY KEY,
    bulletin_id VARCHAR(100) NOT NULL REFERENCES student_bulletins(id) ON DELETE RESTRICT,
    administrator_id UUID NOT NULL,
    accessed_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX bulletin_audits_accessed_idx ON bulletin_decryption_audits(accessed_at DESC);