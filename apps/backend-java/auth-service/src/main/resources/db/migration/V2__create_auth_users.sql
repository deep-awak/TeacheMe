CREATE TABLE auth_users (
    id UUID PRIMARY KEY,
    google_subject VARCHAR(255) UNIQUE,
    email VARCHAR(254) NOT NULL UNIQUE,
    identifiant VARCHAR(40) NOT NULL UNIQUE,
    full_name VARCHAR(80) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('SUPERADMIN', 'ETUDIANT_BENEFICIAIRE', 'ETUDIANT_EXTERNE')),
    account_status VARCHAR(20) NOT NULL CHECK (account_status IN ('EN_ATTENTE', 'VALIDE', 'SUSPENDU')),
    email_verified BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_users_account_status ON auth_users (account_status);