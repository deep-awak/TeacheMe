ALTER TABLE library_resources
    ALTER COLUMN file_data DROP NOT NULL,
    ADD COLUMN drive_file_id VARCHAR(255);