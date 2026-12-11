# Serviço de login

API de autenticação do Radar do Campus (NestJS). Expõe `POST /auth/login`.

- **Contas:** ficam no LDAP. O login procura o usuário pelo `mail` e confere a senha com um bind do próprio usuário.
- **Sessões:** ficam no Postgres (`auth.sessions`), com o email e o perfil copiados no login. Mudanças de perfil no LDAP valem a partir do próximo login (a sessão dura 1 h).

## Como rodar

1. Suba o banco e o LDAP na raiz do projeto: `docker compose up -d postgres ldap`
2. Crie o arquivo `.env` nesta pasta:
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
   LOGIN_PORT=3001
   LDAP_URL=ldap://localhost:389
   LDAP_BIND_DN=cn=admin,dc=radar,dc=local
   LDAP_BIND_PASSWORD=admin
   LDAP_BASE_DN=ou=usuarios,dc=radar,dc=local
   ```
3. Aplique as migrations do banco: veja [`database/README.md`](../../database/README.md)
4. Instale e compile: `npm install && npm run build`
5. Inicie o serviço: `npm start`

As contas de demonstração vêm do `ldap/seed.ldif`: veja [`database/README.md`](../../database/README.md#contas-de-demonstração).
