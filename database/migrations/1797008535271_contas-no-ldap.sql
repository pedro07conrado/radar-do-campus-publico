-- Up Migration
-- As contas passam a viver no LDAP (ou=usuarios,dc=radar,dc=local); o id continua o mesmo uuid,
-- guardado no atributo uid. As tabelas guardam só o id, sem FK, porque o Postgres não enxerga o LDAP.

-- Sessões antigas não têm email/perfil: os usuários fazem login de novo.
DELETE FROM auth.sessions;
ALTER TABLE auth.sessions
  ADD COLUMN email text NOT NULL,
  ADD COLUMN role text NOT NULL CHECK (role IN ('student', 'publisher')),
  DROP CONSTRAINT sessions_account_id_fkey;

ALTER TABLE radar.inscricoes DROP CONSTRAINT inscricoes_usuario_id_fkey;
ALTER TABLE radar.avisos DROP CONSTRAINT avisos_autor_id_fkey;
ALTER TABLE radar.envios DROP CONSTRAINT envios_usuario_id_fkey;

DROP TABLE auth.accounts;

-- Down Migration
-- Irreversível: senhas e perfis agora estão no LDAP, não há como reconstruir auth.accounts.
DO $$ BEGIN RAISE EXCEPTION 'Migration contas-no-ldap não pode ser desfeita'; END $$;
