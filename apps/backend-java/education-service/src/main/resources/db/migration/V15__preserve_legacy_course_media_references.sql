ALTER TABLE course_assets
    ALTER COLUMN storage_key DROP NOT NULL,
    ADD COLUMN source_url VARCHAR(1000);