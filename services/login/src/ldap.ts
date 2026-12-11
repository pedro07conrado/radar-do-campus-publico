import { Client, EqualityFilter, InvalidCredentialsError } from 'ldapts';

export type Role = 'student' | 'publisher';

export interface LdapAccount {
  dn: string;
  id: string;
  email: string;
  role: Role;
}

export interface LdapConfig {
  url: string;
  bindDn: string;
  bindPassword: string;
  baseDn: string;
}

// DN que nunca existe: usado para gastar o mesmo tempo de bind quando o e-mail não existe.
const dnInexistente = 'uid=inexistente';

export class Ldap {
  constructor(private readonly config: LdapConfig) {}

  private client(): Client {
    return new Client({ url: this.config.url, timeout: 5000, connectTimeout: 5000 });
  }

  async findByEmail(email: string): Promise<LdapAccount | null> {
    const client = this.client();
    try {
      await client.bind(this.config.bindDn, this.config.bindPassword);
      const { searchEntries } = await client.search(this.config.baseDn, {
        scope: 'sub',
        // EqualityFilter escapa o valor: um e-mail como "*)(uid=*" não vira filtro.
        filter: new EqualityFilter({ attribute: 'mail', value: email }),
        attributes: ['uid', 'mail', 'employeeType'],
      });
      if (searchEntries.length !== 1) return null;

      const [entry] = searchEntries;
      const role = String(entry.employeeType);
      if (role !== 'student' && role !== 'publisher') return null;
      return { dn: entry.dn, id: String(entry.uid), email: String(entry.mail), role };
    } finally {
      await client.unbind();
    }
  }

  async checkPassword(dn: string | undefined, password: string): Promise<boolean> {
    // Bind com senha vazia é "unauthenticated bind" no LDAP: nunca pode contar como login.
    if (!password) return false;
    const client = this.client();
    try {
      await client.bind(dn ?? `${dnInexistente},${this.config.baseDn}`, password);
      return dn !== undefined;
    } catch (error) {
      if (error instanceof InvalidCredentialsError) return false;
      throw error;
    } finally {
      await client.unbind();
    }
  }
}

export function ldapConfigFromEnv(): LdapConfig {
  const bindPassword = process.env.LDAP_BIND_PASSWORD;
  if (!bindPassword) throw new Error('Defina LDAP_BIND_PASSWORD para o serviço de login.');
  return {
    url: process.env.LDAP_URL ?? 'ldap://localhost:389',
    bindDn: process.env.LDAP_BIND_DN ?? 'cn=admin,dc=radar,dc=local',
    bindPassword,
    baseDn: process.env.LDAP_BASE_DN ?? 'ou=usuarios,dc=radar,dc=local',
  };
}
