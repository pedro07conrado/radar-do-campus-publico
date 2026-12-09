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
