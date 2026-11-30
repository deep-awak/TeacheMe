CREATE TABLE service_metadata (
    service_name VARCHAR(64) PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO service_metadata (service_name) VALUES ('${service-name}');