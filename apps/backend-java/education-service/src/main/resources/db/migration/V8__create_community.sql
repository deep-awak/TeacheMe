CREATE TABLE community_groups (
    id VARCHAR(80) PRIMARY KEY,
    class_id VARCHAR(64) NOT NULL REFERENCES school_classes(id) ON DELETE CASCADE,
    ordinal INTEGER NOT NULL CHECK (ordinal > 0),
    delegate_id UUID,
    created_at TIMESTAMPTZ NOT NULL,
    UNIQUE (class_id, ordinal)
);

CREATE TABLE community_group_members (
    group_id VARCHAR(80) NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (group_id, user_id),
    UNIQUE (user_id)
);
CREATE INDEX community_group_members_user_idx ON community_group_members(user_id);

CREATE TABLE delegate_elections (
    id VARCHAR(100) PRIMARY KEY,
    group_id VARCHAR(80) NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL,
    closes_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('OUVERTE', 'CLOTUREE', 'EGALITE')),
    winner_id UUID,
    CHECK (closes_at > started_at)
);
CREATE INDEX delegate_elections_schedule_idx ON delegate_elections(status, closes_at);

CREATE TABLE delegate_election_candidates (
    election_id VARCHAR(100) NOT NULL REFERENCES delegate_elections(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    PRIMARY KEY (election_id, user_id)
);

CREATE TABLE delegate_election_votes (
    election_id VARCHAR(100) NOT NULL REFERENCES delegate_elections(id) ON DELETE CASCADE,
    voter_id UUID NOT NULL,
    candidate_id UUID NOT NULL,
    voted_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (election_id, voter_id),
    FOREIGN KEY (election_id, candidate_id) REFERENCES delegate_election_candidates(election_id, user_id)
);

CREATE TABLE community_posts (
    id VARCHAR(100) PRIMARY KEY,
    group_id VARCHAR(80) NOT NULL REFERENCES community_groups(id) ON DELETE CASCADE,
    author_id UUID NOT NULL,
    content VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX community_posts_group_created_idx ON community_posts(group_id, created_at DESC, id DESC);

CREATE TABLE community_post_comments (
    id VARCHAR(100) PRIMARY KEY,
    post_id VARCHAR(100) NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    author_id UUID NOT NULL,
    content VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE community_post_likes (
    post_id VARCHAR(100) NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (post_id, user_id)
);

CREATE TABLE global_publications (
    id VARCHAR(100) PRIMARY KEY,
    type VARCHAR(20) NOT NULL CHECK (type IN ('ANNONCE', 'LECON', 'QUIZ', 'CONCOURS', 'EVENEMENT')),
    class_id VARCHAR(64) REFERENCES school_classes(id) ON DELETE SET NULL,
    title VARCHAR(120) NOT NULL,
    content VARCHAR(4000) NOT NULL,
    author_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    image_key VARCHAR(24),
    video_id VARCHAR(11),
    event_starts_at TIMESTAMPTZ,
    event_format VARCHAR(16),
    event_lieu VARCHAR(120),
    event_period VARCHAR(80),
    quiz_correct_index INTEGER
);
CREATE INDEX global_publications_feed_idx ON global_publications(class_id, created_at DESC, id DESC);

CREATE TABLE global_publication_quiz_options (
    publication_id VARCHAR(100) NOT NULL REFERENCES global_publications(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    option_text VARCHAR(160) NOT NULL,
    PRIMARY KEY (publication_id, position)
);
CREATE TABLE global_publication_quiz_responses (
    publication_id VARCHAR(100) NOT NULL REFERENCES global_publications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    option_index INTEGER NOT NULL CHECK (option_index BETWEEN 0 AND 5),
    answered_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (publication_id, user_id)
);
CREATE TABLE global_publication_likes (
    publication_id VARCHAR(100) NOT NULL REFERENCES global_publications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (publication_id, user_id)
);
CREATE TABLE global_publication_comments (
    id VARCHAR(100) PRIMARY KEY,
    publication_id VARCHAR(100) NOT NULL REFERENCES global_publications(id) ON DELETE CASCADE,
    author_id UUID NOT NULL,
    content VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE global_publication_event_participants (
    publication_id VARCHAR(100) NOT NULL REFERENCES global_publications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    registered_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (publication_id, user_id)
);

CREATE TABLE event_proposals (
    id VARCHAR(100) PRIMARY KEY,
    full_name VARCHAR(80) NOT NULL,
    email VARCHAR(254) NOT NULL,
    organization VARCHAR(100),
    title VARCHAR(120) NOT NULL,
    proposal_type VARCHAR(32) NOT NULL,
    format VARCHAR(16) NOT NULL,
    venue VARCHAR(100),
    desired_period VARCHAR(80),
    description VARCHAR(1200) NOT NULL,
    volunteer_commitment BOOLEAN NOT NULL,
    contact_consent BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    published_at TIMESTAMPTZ,
    published_publication_id VARCHAR(100) REFERENCES global_publications(id) ON DELETE SET NULL
);
CREATE INDEX event_proposals_created_idx ON event_proposals(created_at DESC);