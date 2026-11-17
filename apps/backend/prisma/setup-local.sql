\set ON_ERROR_STOP on

SELECT CASE
  WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'teachme')
    THEN 'ALTER ROLE teachme LOGIN'
  ELSE 'CREATE ROLE teachme LOGIN'
END
\gexec

\password teachme

SELECT 'CREATE DATABASE teachme OWNER teachme'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'teachme')
\gexec
