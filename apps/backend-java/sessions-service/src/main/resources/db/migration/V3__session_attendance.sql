CREATE TABLE session_attendance (
    session_id VARCHAR(40) NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    present BOOLEAN NOT NULL,
    marked_by UUID NOT NULL,
    marked_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (session_id, user_id)
);
CREATE INDEX idx_session_attendance_user ON session_attendance(user_id, marked_at DESC);