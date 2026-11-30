CREATE TABLE delegate_election_historical_votes (
    election_id VARCHAR(100) NOT NULL REFERENCES delegate_elections(id) ON DELETE CASCADE,
    candidate_id UUID NOT NULL,
    vote_count INTEGER NOT NULL CHECK (vote_count >= 0),
    PRIMARY KEY (election_id, candidate_id),
    FOREIGN KEY (election_id, candidate_id) REFERENCES delegate_election_candidates(election_id, user_id)
);

CREATE TABLE delegate_election_historical_voters (
    election_id VARCHAR(100) NOT NULL REFERENCES delegate_elections(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    PRIMARY KEY (election_id, user_id)
);