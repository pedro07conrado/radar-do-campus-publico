# Banco de dados

Migrations de todos os serviços do Radar do Campus, em um só lugar. O versionamento usa o [node-pg-migrate](https://salsita.github.io/node-pg-migrate/) com arquivos SQL na pasta `migrations/`.

| Schema | Dono | Tabelas |
|--------|------|---------|
| `auth` | Serviço de login | `sessions` |
| `radar` | Serviço de avisos | `tipos_aviso`, `inscricoes`, `avisos`, `envios` |

As contas (email, senha e perfil) ficam no LDAP, não no Postgres: veja [`ldap/`](../ldap/). As tabelas guardam só o id do usuário (o `uid` da entrada no LDAP), sem chave estrangeira.

## Como rodar

1. Suba o banco na raiz do projeto: `docker compose up -d`
2. Crie o arquivo `.env` nesta pasta:
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
   ```
3. Instale: `npm install`
4. Aplique as migrations: `npm run migrate -- up`

Rode as migrations antes de iniciar qualquer serviço: os serviços não criam tabelas sozinhos.

## Contas de demonstração

As contas vêm do `ldap/seed.ldif`, carregado na primeira vez que o container `ldap` sobe:

| Email | Senha | Perfil |
|-------|-------|--------|
| `estudante@example.test` | `estudante-demo-123` | `student` |
| `publicador@example.test` | `publicador-demo-123` | `publisher` |

As senhas estão no repositório: não use esse LDAP em produção sem remover essas contas. A antiga migration `seed-contas-demo` ainda roda, mas a `contas-no-ldap` apaga a tabela `auth.accounts` logo depois.

## Comandos

```
npm run migrate -- up            # aplica as migrations pendentes
npm run migrate -- down          # desfaz a última migration
npm run migrate -- create nome   # cria migrations/<timestamp>_nome.sql
```

## Como o `npm run migrate` funciona

O script, definido no `package.json`, roda:

```
node --env-file-if-exists=.env node_modules/node-pg-migrate/bin/node-pg-migrate.js -m migrations -j sql
```

| Parte | O que faz |
|-------|-----------|
| `--env-file-if-exists=.env` | Carrega o `.env`, de onde vem a `DATABASE_URL` |
| `-m migrations` | Lê as migrations da pasta `migrations/` |
| `-j sql` | Cria as novas migrations (`create`) em SQL |

Tudo depois do `--` é repassado ao node-pg-migrate (`up`, `down`, `create nome`).

No `up`, ele:

1. Pega um lock no banco (`pg_advisory_lock`). Se outra execução já estiver rodando, esta falha na hora em vez de aplicar a mesma migration duas vezes.
2. Compara os arquivos de `migrations/` com os registrados em `public.pgmigrations`.
3. Roda as pendentes em ordem de timestamp, todas em uma única transação: se qualquer uma falhar, nenhuma fica aplicada.
4. Registra cada migration aplicada em `public.pgmigrations`.

O `down` faz o caminho inverso: roda a seção `-- Down Migration` da última migration aplicada e apaga o registro dela. Para desfazer mais de uma, use `npm run migrate -- down 2`.

## Observações

- Cada arquivo tem duas seções:
  ```sql
  -- Up Migration
  ALTER TABLE radar.avisos ADD COLUMN resumo text;

  -- Down Migration
  ALTER TABLE radar.avisos DROP COLUMN resumo;
  ```
- Nunca edite uma migration que já foi aplicada; crie uma nova.
- A ordem importa: as migrations rodam por timestamp, então uma migration nova precisa de timestamp maior que todas as já aplicadas.
- A `contas-no-ldap` não tem `down`: senhas e perfis estão no LDAP, não há como reconstruir `auth.accounts`.
- Cuidado: `down` apaga as tabelas da migration desfeita, com todos os dados.
