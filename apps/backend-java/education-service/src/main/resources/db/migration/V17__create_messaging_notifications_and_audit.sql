CREATE TABLE chat_messages (
    id UUID PRIMARY KEY,
    class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL,
    recipient_id UUID,
    content VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_chat_message_scope CHECK ((class_id IS NULL) <> (recipient_id IS NULL)),
    CONSTRAINT ck_chat_message_recipient CHECK (recipient_id IS NULL OR recipient_id <> sender_id)
);
CREATE INDEX idx_chat_messages_class_created ON chat_messages(class_id, created_at DESC) WHERE class_id IS NOT NULL;
CREATE INDEX idx_chat_messages_private_created ON chat_messages(sender_id, recipient_id, created_at DESC) WHERE recipient_id IS NOT NULL;
CREATE INDEX idx_chat_messages_private_recipient ON chat_messages(recipient_id, sender_id, created_at DESC) WHERE recipient_id IS NOT NULL;

CREATE TABLE user_notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    notification_type VARCHAR(40) NOT NULL,
    title VARCHAR(120) NOT NULL,
    body VARCHAR(500) NOT NULL,
    resource_id VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMPTZ
);
CREATE INDEX idx_user_notifications_unread ON user_notifications(user_id, created_at DESC) WHERE read_at IS NULL;

CREATE TABLE audit_events (
    id UUID PRIMARY KEY,
    actor_id UUID NOT NULL,
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(80) NOT NULL,
    resource_id VARCHAR(120),
    details VARCHAR(500) NOT NULL DEFAULT '',
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_audit_events_occurred ON audit_events(occurred_at DESC);
CREATE INDEX idx_audit_events_actor ON audit_events(actor_id, occurred_at DESC);