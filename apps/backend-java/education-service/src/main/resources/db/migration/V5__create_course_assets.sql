ALTER TABLE courses
    ADD COLUMN video_title VARCHAR(200),
    ADD COLUMN video_duration VARCHAR(40),
    ADD COLUMN official_program_id VARCHAR(120),
    ADD COLUMN official_program_section_id VARCHAR(120),
    ADD COLUMN youtube_search_url VARCHAR(1000),
    ADD COLUMN quiz JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE course_assets (
    id UUID PRIMARY KEY,
    course_id VARCHAR(64) NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    file_name VARCHAR(180) NOT NULL,
    mime_type VARCHAR(80) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_course_assets_course ON course_assets (course_id, uploaded_at);