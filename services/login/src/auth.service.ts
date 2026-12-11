import { UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Database } from './database';
import { Ldap, Role } from './ldap';

interface SessionUser {
  id: string;
  email: string;
  role: Role;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class AuthService {
  constructor(private readonly db: Database, private readonly ldap: Pick<Ldap, 'findByEmail' | 'checkPassword'>) {}

  async login(email: string, password: string) {
    // As contas estão no LDAP: a senha é conferida com um bind do próprio usuário.
    const account = await this.ldap.findByEmail(email);
    const matches = await this.ldap.checkPassword(account?.dn, password);
    if (!account || !matches) throw new UnauthorizedException('Credenciais inválidas.');

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.db.query(`
      INSERT INTO auth.sessions (token_hash, account_id, email, role, expires_at)
      VALUES ($1, $2, $3, $4, $5)
    `, [hashToken(token), account.id, account.email, account.role, expiresAt]);

    const { id, role } = account;
    return { token, expiresAt, user: { id, email: account.email, role } };
  }

  async session(authorization: string | undefined) {
    const token = authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/i)?.[1];
    if (!token) throw new UnauthorizedException('Sessão inválida ou expirada.');

    // email e perfil são gravados no login: a sessão não depende do LDAP a cada requisição.
    const { rows: [user] } = await this.db.query<SessionUser>(`
      SELECT account_id AS id, email, role
      FROM auth.sessions
      WHERE token_hash = $1 AND expires_at > now()
    `, [hashToken(token)]);
    if (!user) throw new UnauthorizedException('Sessão inválida ou expirada.');
    return { user };
  }
}
