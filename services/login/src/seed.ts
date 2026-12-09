import { randomUUID } from 'node:crypto';
import { initializeDatabase, openDatabase } from './database';
import { hashPassword, maxPasswordLength } from './password';

const accounts = [
  { email: 'estudante@example.test', role: 'student', env: 'LOGIN_DEMO_STUDENT_PASSWORD' },
  { email: 'publicador@example.test', role: 'publisher', env: 'LOGIN_DEMO_PUBLISHER_PASSWORD' },
] as const;

async function seed(): Promise<void> {
  const demoAccounts = accounts.map((account) => {
    const password = process.env[account.env];
    if (!password || password.length < 12 || password.length > maxPasswordLength) {
      throw new Error(`Defina ${account.env} com 12 a ${maxPasswordLength} caracteres.`);
    }
    return { ...account, password };
  });

  const db = openDatabase();
  try {
    await initializeDatabase(db);
    for (const { email, role, password } of demoAccounts) {
      await db.query(`
        INSERT INTO auth.accounts (id, email, role, password_hash)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, [randomUUID(), email, role, await hashPassword(password)]);
    }
    console.log('Contas de demonstração disponíveis.');
  } finally {
    await db.end();
  }
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Falha ao criar as contas.');
  process.exitCode = 1;
});
