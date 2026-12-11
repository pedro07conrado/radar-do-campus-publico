# LDAP

Diretório de usuários do Radar do Campus (OpenLDAP em Alpine). Substitui a antiga tabela `auth.accounts` do Postgres.

| Antes (`auth.accounts`) | Agora (`uid=<id>,ou=usuarios,dc=radar,dc=local`) |
|-------------------------|--------------------------------------------------|
| `id` | `uid` (o mesmo uuid; `sessions`, `inscricoes`, `avisos` e `envios` guardam esse valor) |
| `email` | `mail` |
| `role` | `employeeType` (`student` ou `publisher`) |
| `password_hash` | `userPassword` (`{SSHA}`) |

## Como funciona

- Na primeira vez que o container sobe, o `seed.ldif` é carregado com as contas de demonstração (veja [`database/README.md`](../database/README.md#contas-de-demonstração)). Depois os dados ficam no volume `ldapdata`.
- Os serviços de login e de avisos fazem bind como `cn=admin,dc=radar,dc=local` para buscar usuários. Quem não está autenticado não lê nada, e a senha (`userPassword`) só serve para bind.
- Para recarregar o seed do zero: `docker compose down` e `docker volume rm radar-do-campus-publico_ldapdata`.

## Consultar

```
ldapsearch -x -H ldap://localhost -D cn=admin,dc=radar,dc=local -w admin -b ou=usuarios,dc=radar,dc=local
```

## Adicionar um usuário

Gere o hash com `docker compose exec ldap slappasswd -s <senha>` e aplique um LDIF:

```
dn: uid=<uuid novo>,ou=usuarios,dc=radar,dc=local
objectClass: inetOrgPerson
uid: <uuid novo>
cn: Nome
sn: Sobrenome
mail: pessoa@example.test
employeeType: student
userPassword: {SSHA}...
```

```
ldapadd -x -H ldap://localhost -D cn=admin,dc=radar,dc=local -w admin -f usuario.ldif
```
