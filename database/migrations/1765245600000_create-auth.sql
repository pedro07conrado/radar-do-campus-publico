-- Up Migration
-- IF NOT EXISTS: adota bancos criados pelo antigo initializeDatabase do serviço de login.
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.accounts (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('student', 'publisher')),
  password_hash text NOT NULL
);

CREATE TABLE IF NOT EXISTS auth.sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES auth.accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

-- Down Migration
DROP TABLE auth.sessions;
DROP TABLE auth.accounts;
