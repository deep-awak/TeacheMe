CREATE TABLE library_folders (
    id VARCHAR(100) PRIMARY KEY,
    owner_id UUID NOT NULL,
    parent_id VARCHAR(100) REFERENCES library_folders(id) ON DELETE CASCADE,
    name VARCHAR(60) NOT NULL,
    is_root BOOLEAN NOT NULL DEFAULT FALSE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    default_key VARCHAR(24),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE UNIQUE INDEX library_folders_sibling_name_uq ON library_folders(owner_id, COALESCE(parent_id, ''), lower(name));
CREATE INDEX library_folders_owner_parent_idx ON library_folders(owner_id, parent_id);

CREATE TABLE library_resources (
    id VARCHAR(100) PRIMARY KEY,
    owner_id UUID NOT NULL,
    folder_id VARCHAR(100) REFERENCES library_folders(id) ON DELETE SET NULL,
    course_id VARCHAR(100),
    title VARCHAR(120) NOT NULL,
    subject VARCHAR(60) NOT NULL,
    resource_type VARCHAR(16) NOT NULL CHECK (resource_type IN ('PDF', 'OFFICE', 'VIDEO', 'AUDIO', 'NOTE')),
    file_name VARCHAR(160) NOT NULL,
    mime_type VARCHAR(160) NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size >= 0),
    visibility VARCHAR(24) NOT NULL CHECK (visibility IN ('PRIVATE', 'SHARED_WITH_USERS', 'PUBLIC_PLATFORM')),
    file_data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX library_resources_owner_folder_idx ON library_resources(owner_id, folder_id, created_at DESC);
CREATE INDEX library_resources_visibility_idx ON library_resources(visibility, created_at DESC);

CREATE TABLE library_resource_shares (
    resource_id VARCHAR(100) NOT NULL REFERENCES library_resources(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    shared_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (resource_id, user_id)
);
CREATE INDEX library_resource_shares_user_idx ON library_resource_shares(user_id);