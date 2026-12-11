import { Client, EqualityFilter, OrFilter } from "ldapts";

const bindPassword = process.env.LDAP_BIND_PASSWORD;
if (!bindPassword)
    throw new Error('Defina LDAP_BIND_PASSWORD para o serviço de avisos.');

const config = {
    url: process.env.LDAP_URL ?? 'ldap://localhost:389',
    bindDn: process.env.LDAP_BIND_DN ?? 'cn=admin,dc=radar,dc=local',
    baseDn: process.env.LDAP_BASE_DN ?? 'ou=usuarios,dc=radar,dc=local',
};

/** Busca o e-mail de cada usuário no LDAP. Ids que não existem mais no diretório ficam de fora do mapa. */
export async function buscarEmails(ids: string[]): Promise<Map<string, string>> {
    const emails = new Map<string, string>();
    if (ids.length === 0) return emails;

    const client = new Client({ url: config.url, timeout: 5000, connectTimeout: 5000 });
    try {
        await client.bind(config.bindDn, bindPassword!);
        // shortcut: um filtro OR com todos os ids; paginar em lotes se um tipo de aviso passar de alguns milhares de inscritos.
        const { searchEntries } = await client.search(config.baseDn, {
            scope: 'sub',
            filter: new OrFilter({
                filters: ids.map(id => new EqualityFilter({ attribute: 'uid', value: id }))
            }),
            attributes: ['uid', 'mail'],
        });
        for (const entry of searchEntries) {
            if (entry.uid && entry.mail) emails.set(String(entry.uid), String(entry.mail));
        }
        return emails;
    } finally {
        await client.unbind();
    }
}
