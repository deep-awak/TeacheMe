CREATE TABLE official_programs (
    id VARCHAR(120) PRIMARY KEY,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    class_name VARCHAR(80) NOT NULL,
    level VARCHAR(40) NOT NULL,
    source_url VARCHAR(1000),
    storage_key VARCHAR(255),
    download_name VARCHAR(180) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(24) NOT NULL CHECK (status IN ('EN_ATTENTE', 'TELECHARGE', 'INDEXE')),
    extracted_text_length INTEGER NOT NULL DEFAULT 0 CHECK (extracted_text_length >= 0),
    chunk_count INTEGER NOT NULL DEFAULT 0 CHECK (chunk_count >= 0),
    error TEXT,
    publication_status VARCHAR(24) NOT NULL DEFAULT 'NON_ANALYSE'
        CHECK (publication_status IN ('NON_ANALYSE', 'BROUILLON', 'VALIDEE', 'PUBLIEE')),
    plan JSONB,
    published_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_official_program_class ON official_programs (class_id);
CREATE INDEX idx_official_program_publication ON official_programs (class_id, publication_status);

CREATE TABLE official_program_chunks (
    id VARCHAR(64) PRIMARY KEY,
    program_id VARCHAR(120) NOT NULL REFERENCES official_programs(id) ON DELETE CASCADE,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE RESTRICT,
    class_name VARCHAR(80) NOT NULL,
    level VARCHAR(40) NOT NULL,
    subject VARCHAR(100),
    content TEXT NOT NULL
);

CREATE INDEX idx_official_program_chunks_class ON official_program_chunks (class_id);

CREATE TABLE learning_progress (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    program_id VARCHAR(120) NOT NULL REFERENCES official_programs(id) ON DELETE CASCADE,
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    weekly_xp INTEGER NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
    weekly_period VARCHAR(10) NOT NULL DEFAULT '',
    league VARCHAR(16) NOT NULL DEFAULT 'BRONZE'
        CHECK (league IN ('BRONZE', 'ARGENT', 'OR', 'PLATINE')),
    chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT uq_learning_progress_user_program UNIQUE (user_id, program_id)
);

CREATE INDEX idx_learning_progress_program_xp ON learning_progress (program_id, weekly_xp DESC);

CREATE TABLE profile_badges (
    id VARCHAR(120) PRIMARY KEY,
    user_id UUID NOT NULL,
    code VARCHAR(80) NOT NULL,
    title VARCHAR(120) NOT NULL,
    description VARCHAR(500) NOT NULL,
    category VARCHAR(24) NOT NULL CHECK (category IN ('QUIZ', 'CONCOURS', 'EVENEMENT', 'ELECTION')),
    earned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_profile_badge_user_code UNIQUE (user_id, code)
);

CREATE INDEX idx_profile_badges_user ON profile_badges (user_id, earned_at DESC);