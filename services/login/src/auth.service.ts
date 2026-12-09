import { UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Database } from './database';
import { verifyPassword } from './password';

type Role = 'student' | 'publisher';

interface Account {
  id: string;
  email: string;
  role: Role;
  password_hash: string;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class AuthService {
  constructor(private readonly db: Database) {}

  async login(email: string, password: string) {
    const { rows: [account] } = await this.db.query<Account>(`
      SELECT id, email, role, password_hash
      FROM auth.accounts
      WHERE email = $1
    `, [email]);

    const matches = await verifyPassword(password, account?.password_hash);
    if (!account || !matches) throw new UnauthorizedException('Credenciais inválidas.');

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.db.query(`
      INSERT INTO auth.sessions (token_hash, account_id, expires_at)
      VALUES ($1, $2, $3)
    `, [hashToken(token), account.id, expiresAt]);

    const { id, role } = account;
    return { token, expiresAt, user: { id, email: account.email, role } };
  }

  async session(authorization: string | undefined) {
    const token = authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/i)?.[1];
    if (!token) throw new UnauthorizedException('Sessão inválida ou expirada.');

    const { rows: [user] } = await this.db.query<Pick<Account, 'id' | 'email' | 'role'>>(`
      SELECT accounts.id, accounts.email, accounts.role
      FROM auth.sessions AS sessions
      JOIN auth.accounts AS accounts ON accounts.id = sessions.account_id
      WHERE sessions.token_hash = $1 AND sessions.expires_at > now()
    `, [hashToken(token)]);
    if (!user) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return { user };
  }
}
