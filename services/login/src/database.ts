import { Pool, QueryResultRow } from 'pg';

export interface Database {
  query<Row extends QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<{ rows: Row[] }>;
  end(): Promise<void>;
}

export function openDatabase(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Defina DATABASE_URL para o serviço de login.');
  return new Pool({ connectionString });
}

export async function initializeDatabase(db: Database): Promise<void> {
  await db.query('CREATE SCHEMA IF NOT EXISTS auth');
  await db.query(`
    CREATE TABLE IF NOT EXISTS auth.accounts (
      id uuid PRIMARY KEY,
      email text NOT NULL UNIQUE,
      role text NOT NULL CHECK (role IN ('student', 'publisher')),
      password_hash text NOT NULL
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS auth.sessions (
      token_hash text PRIMARY KEY,
      account_id uuid NOT NULL REFERENCES auth.accounts(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL
    )
  `);
}
