CREATE TABLE study_sessions (
    id VARCHAR(40) PRIMARY KEY,
    organizer_id UUID NOT NULL,
    primary_class_id VARCHAR(64) NOT NULL,
    subject VARCHAR(60) NOT NULL,
    theme VARCHAR(140) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity BETWEEN 5 AND 10),
    status VARCHAR(24) NOT NULL,
    calendar_event_id VARCHAR(128),
    meet_url VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CHECK (ends_at > starts_at)
);

CREATE INDEX study_sessions_status_schedule_idx ON study_sessions(status, starts_at, ends_at);
CREATE INDEX study_sessions_organizer_idx ON study_sessions(organizer_id, created_at DESC);

CREATE TABLE session_target_classes (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    class_id VARCHAR(64) NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, class_id)
);
CREATE INDEX session_target_classes_class_idx ON session_target_classes(class_id, session_id);

CREATE TABLE session_class_scheduling_locks (
    class_id VARCHAR(64) PRIMARY KEY
);

CREATE TABLE session_registrations (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    user_id UUID NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, user_id)
);

CREATE TABLE session_selected_participants (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    user_id UUID NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, user_id)
);

CREATE TABLE session_invitations (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    user_id UUID NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, user_id)
);

CREATE TABLE session_accepted_invitations (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    user_id UUID NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, user_id)
);

CREATE TABLE session_declined_invitations (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    user_id UUID NOT NULL,
    PRIMARY KEY (session_id, position),
    UNIQUE (session_id, user_id)
);

CREATE TABLE session_feedback (
    id VARCHAR(40) PRIMARY KEY,
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    author_id UUID NOT NULL,
    author_name VARCHAR(120) NOT NULL,
    organizer_id UUID NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    UNIQUE (session_id, author_id)
);
CREATE INDEX session_feedback_session_created_idx ON session_feedback(session_id, created_at DESC);

CREATE TABLE google_calendar_credentials (
    user_id UUID PRIMARY KEY,
    encrypted_refresh_token TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE google_calendar_oauth_states (
    state_hash VARCHAR(64) PRIMARY KEY,
    user_id UUID NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX google_calendar_oauth_states_expiry_idx ON google_calendar_oauth_states(expires_at);